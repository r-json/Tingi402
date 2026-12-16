/* global console */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "../..");
const OUT_DIR = path.join(ROOT_DIR, "artifacts/demo-video");
const MASTER_DIR = path.join(OUT_DIR, "master-acts");
const SCENES_PATH = path.join(__dirname, "scenes.json");
const AUDIO_MANIFEST_PATH = path.join(OUT_DIR, "audio-manifest.json");
const RECORD_MANIFEST_PATH = path.join(OUT_DIR, "manifest.json");
const FINAL_MP4_PATH = path.join(OUT_DIR, "tingi402-apple-launch.mp4");
const SUBTITLES_ASS_PATH = path.join(OUT_DIR, "subtitles.ass");

const FPS = 60;
const XFADE_SEC = 0.3;

const TARGET_ACT_DURATIONS = {
  "scene-01": 16.4,
  "scene-02": 18.0,
  "scene-03": 24.0,
  "scene-04": 26.5, // includes 2.2s kinetic intro
  "scene-05": 25.5, // includes 2.2s kinetic intro
  "scene-06": 11.5,
  "scene-07": 12.8,
};

function runFfmpeg(args) {
  execFileSync("ffmpeg", args, { stdio: ["ignore", "pipe", "pipe"] });
}

function probeDurationSec(filePath) {
  const out = execFileSync(
    "ffprobe",
    [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "default=noprint_wrappers=1:nokey=1",
      filePath,
    ],
    { encoding: "utf8" }
  ).trim();
  const val = Number.parseFloat(out);
  if (!Number.isFinite(val)) throw new Error(`Invalid ffprobe duration for ${filePath}`);
  return val;
}

function buildZoompanFilter(zooms) {
  const active = (zooms || []).filter((z) => z && z.zoom > 1.01 && z.endSec > z.startSec);
  if (active.length === 0) {
    return `fps=${FPS},scale=1280:720:flags=lanczos,setsar=1`;
  }

  // Piecewise Apple exponential ease-out: (1 - 2^(-8*p)) / (1 - 2^(-8))
  const normConst = "0.99609375";
  const zTerms = active.map((z) => {
    const s = z.startSec.toFixed(3);
    const p1 = Math.max(z.startSec + 0.15, z.peakSec).toFixed(3);
    const p2 = Math.max(Number(p1) + 0.1, z.holdEndSec).toFixed(3);
    const e = Math.max(Number(p2) + 0.15, z.endSec).toFixed(3);
    const amp = (z.zoom - 1).toFixed(4);
    const dIn = Math.max(0.15, Number(p1) - Number(s)).toFixed(3);
    const dOut = Math.max(0.15, Number(e) - Number(p2)).toFixed(3);
    const easeIn = `((1-pow(2,-8*((in/${FPS}-${s})/${dIn})))/${normConst})`;
    const easeOut = `(1-((1-pow(2,-8*((in/${FPS}-${p2})/${dOut})))/${normConst}))`;
    return `if(lt(in/${FPS},${s}),0,if(lt(in/${FPS},${p1}),${amp}*${easeIn},if(lt(in/${FPS},${p2}),${amp},if(lt(in/${FPS},${e}),${amp}*${easeOut},0))))`;
  });

  const zExpr = `1+${zTerms.join("+")}`;

  let fxExpr = "0.5";
  let fyExpr = "0.5";
  for (let i = active.length - 1; i >= 0; i--) {
    const z = active[i];
    const s = z.startSec.toFixed(3);
    const e = z.endSec.toFixed(3);
    fxExpr = `if(between(in/${FPS},${s},${e}),${z.focusX.toFixed(4)},${fxExpr})`;
    fyExpr = `if(between(in/${FPS},${s},${e}),${z.focusY.toFixed(4)},${fyExpr})`;
  }

  const xExpr = `max(0,min(iw-iw/zoom,iw*(${fxExpr})-iw/zoom/2))`;
  const yExpr = `max(0,min(ih-ih/zoom,ih*(${fyExpr})-ih/zoom/2))`;

  return [
    `fps=${FPS}`,
    "scale=1920:1080:flags=lanczos",
    `zoompan=z='${zExpr}':x='${xExpr}':y='${yExpr}':d=1:s=1920x1080:fps=${FPS}`,
    "scale=1280:720:flags=lanczos",
    "setsar=1",
  ].join(",");
}

function remapZoomsByScale(zooms, scaleFactor) {
  return (zooms || []).map((z) => ({
    ...z,
    startSec: Number((z.startSec * scaleFactor).toFixed(3)),
    peakSec: Number((z.peakSec * scaleFactor).toFixed(3)),
    holdEndSec: Number((z.holdEndSec * scaleFactor).toFixed(3)),
    endSec: Number((z.endSec * scaleFactor).toFixed(3)),
  }));
}

function buildLiveSegmentVideo(entry, targetDurSec, outFile) {
  const inputPath = path.join(ROOT_DIR, entry.videoPath);
  const trimStart = Math.max(0, entry.trimStartSec || 0);
  const rawDur = entry.rawDurationSec || probeDurationSec(inputPath);
  const availDur = Math.max(1.0, (entry.trimEndSec || rawDur) - trimStart);

  // Special smart speed-ramp for Act 04 live Trustless Work wait segment
  if (
    entry.id === "scene-04" &&
    typeof entry.waitStartSec === "number" &&
    typeof entry.waitEndSec === "number" &&
    entry.waitEndSec > entry.waitStartSec + 4
  ) {
    const preDur = entry.waitStartSec;
    const waitDur = entry.waitEndSec - entry.waitStartSec;
    const postDur = Math.max(2.0, availDur - entry.waitEndSec);
    const desiredWaitDur = Math.max(6.5, targetDurSec - preDur - postDur);
    const speedUp = Math.max(1.0, Math.min(3.5, waitDur / desiredWaitDur));
    const newWaitDur = waitDur / speedUp;
    const totalOut = preDur + newWaitDur + postDur;

    const remappedZooms = (entry.zooms || []).map((z) => {
      const shift = (t) => {
        if (t <= entry.waitStartSec) return t;
        if (t <= entry.waitEndSec) return entry.waitStartSec + (t - entry.waitStartSec) / speedUp;
        return entry.waitStartSec + newWaitDur + (t - entry.waitEndSec);
      };
      return {
        ...z,
        startSec: Number(shift(z.startSec).toFixed(3)),
        peakSec: Number(shift(z.peakSec).toFixed(3)),
        holdEndSec: Number(shift(z.holdEndSec).toFixed(3)),
        endSec: Number(shift(z.endSec).toFixed(3)),
      };
    });

    const tmpRamped = outFile.replace(/\.mp4$/, ".ramped.mp4");
    const t0 = trimStart;
    const t1 = trimStart + preDur;
    const t2 = trimStart + entry.waitEndSec;
    const t3 = trimStart + availDur;

    const fc = [
      `[0:v]trim=start=${t0.toFixed(3)}:end=${t1.toFixed(3)},setpts=PTS-STARTPTS[v0]`,
      `[0:v]trim=start=${t1.toFixed(3)}:end=${t2.toFixed(3)},setpts=(PTS-STARTPTS)/${speedUp.toFixed(4)}[v1]`,
      `[0:v]trim=start=${t2.toFixed(3)}:end=${t3.toFixed(3)},setpts=PTS-STARTPTS[v2]`,
      "[v0][v1][v2]concat=n=3:v=1:a=0[vcat]",
    ].join(";");

    runFfmpeg([
      "-y",
      "-i",
      inputPath,
      "-filter_complex",
      fc,
      "-map",
      "[vcat]",
      "-r",
      String(FPS),
      "-c:v",
      "libx264",
      "-crf",
      "14",
      "-preset",
      "fast",
      "-pix_fmt",
      "yuv420p",
      tmpRamped,
    ]);

    const padExtra = Math.max(0, targetDurSec - totalOut);
    const zpFilter = buildZoompanFilter(remappedZooms);
    const vf =
      padExtra > 0.05
        ? `${zpFilter},tpad=stop_mode=clone:stop_duration=${padExtra.toFixed(3)},trim=duration=${targetDurSec.toFixed(3)}`
        : `${zpFilter},trim=duration=${targetDurSec.toFixed(3)}`;

    runFfmpeg([
      "-y",
      "-i",
      tmpRamped,
      "-vf",
      vf,
      "-r",
      String(FPS),
      "-c:v",
      "libx264",
      "-crf",
      "15",
      "-preset",
      "fast",
      "-pix_fmt",
      "yuv420p",
      outFile,
    ]);
    fs.rmSync(tmpRamped, { force: true });
    return probeDurationSec(outFile);
  }

  // General live clip: trim -> optional mild speed fit (if slightly longer) -> 60fps zoompan -> tpad if shorter
  let ptsScale = 1.0;
  if (availDur > targetDurSec + 0.5) {
    ptsScale = Math.max(0.72, targetDurSec / availDur);
  }
  const scaledDur = availDur * ptsScale;
  const padExtra = Math.max(0, targetDurSec - scaledDur);
  const remappedZooms = remapZoomsByScale(entry.zooms, ptsScale);
  const zpFilter = buildZoompanFilter(remappedZooms);

  const preFilters = [
    `trim=start=${trimStart.toFixed(3)}:duration=${availDur.toFixed(3)}`,
    `setpts=(PTS-STARTPTS)*${ptsScale.toFixed(5)}`,
    zpFilter,
  ];
  if (padExtra > 0.04) {
    preFilters.push(`tpad=stop_mode=clone:stop_duration=${padExtra.toFixed(3)}`);
  }
  preFilters.push(`trim=duration=${targetDurSec.toFixed(3)}`, "setpts=PTS-STARTPTS");

  runFfmpeg([
    "-y",
    "-i",
    inputPath,
    "-vf",
    preFilters.join(","),
    "-r",
    String(FPS),
    "-c:v",
    "libx264",
    "-crf",
    "15",
    "-preset",
    "fast",
    "-pix_fmt",
    "yuv420p",
    outFile,
  ]);
  return probeDurationSec(outFile);
}

function buildMasterActVideo(entry, targetDurSec, outFile) {
  if (entry.kind === "kinetic") {
    const inputPath = path.join(ROOT_DIR, entry.videoPath);
    const inDur = probeDurationSec(inputPath);
    const padExtra = Math.max(0, targetDurSec - inDur);
    const vfParts = [`fps=${FPS}`, "scale=1280:720:flags=lanczos", "setsar=1"];
    if (padExtra > 0.04) {
      vfParts.push(`tpad=stop_mode=clone:stop_duration=${padExtra.toFixed(3)}`);
    }
    vfParts.push(`trim=duration=${targetDurSec.toFixed(3)}`, "setpts=PTS-STARTPTS");
    runFfmpeg([
      "-y",
      "-i",
      inputPath,
      "-vf",
      vfParts.join(","),
      "-r",
      String(FPS),
      "-c:v",
      "libx264",
      "-crf",
      "15",
      "-preset",
      "fast",
      "-pix_fmt",
      "yuv420p",
      outFile,
    ]);
    return { durationSec: probeDurationSec(outFile), audioOffsetInActSec: 0 };
  }

  if (entry.kind === "hybrid") {
    const introPath = path.join(ROOT_DIR, entry.introVideoPath);
    const introDur = probeDurationSec(introPath);
    const introFade = 0.25;
    const liveTargetDur = Math.max(10.0, targetDurSec - introDur + introFade);
    const tmpLive = outFile.replace(/\.mp4$/, ".liveonly.mp4");
    buildLiveSegmentVideo(entry, liveTargetDur, tmpLive);

    const offset = Math.max(0.5, introDur - introFade);
    runFfmpeg([
      "-y",
      "-i",
      introPath,
      "-i",
      tmpLive,
      "-filter_complex",
      `[0:v]fps=${FPS},scale=1280:720:flags=lanczos,setsar=1,format=yuv420p[v0];` +
        `[1:v]fps=${FPS},scale=1280:720:flags=lanczos,setsar=1,format=yuv420p[v1];` +
        `[v0][v1]xfade=transition=fade:duration=${introFade.toFixed(2)}:offset=${offset.toFixed(3)}[vout]`,
      "-map",
      "[vout]",
      "-r",
      String(FPS),
      "-c:v",
      "libx264",
      "-crf",
      "15",
      "-preset",
      "fast",
      "-pix_fmt",
      "yuv420p",
      outFile,
    ]);
    fs.rmSync(tmpLive, { force: true });
    return {
      durationSec: probeDurationSec(outFile),
      audioOffsetInActSec: Number((introDur - 0.35).toFixed(3)),
    };
  }

  const dur = buildLiveSegmentVideo(entry, targetDurSec, outFile);
  return { durationSec: dur, audioOffsetInActSec: 0 };
}

function formatAssTime(sec) {
  const clamped = Math.max(0, sec);
  const h = Math.floor(clamped / 3600);
  const m = Math.floor((clamped % 3600) / 60);
  const s = Math.floor(clamped % 60);
  const cs = Math.floor((clamped - Math.floor(clamped)) * 100);
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

function escapeAssText(str) {
  return str.replace(/\\/g, "\\\\").replace(/\{/g, "\\{").replace(/\}/g, "\\}");
}

function writeAppleSubtitlesAss(timelineActs, audioById, assPath) {
  const header = [
    "[Script Info]",
    "ScriptType: v4.00+",
    "PlayResX: 1280",
    "PlayResY: 720",
    "WrapStyle: 2",
    "ScaledBorderAndShadow: yes",
    "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    "Style: Keynote,HarmonyOS Sans,26,&H00FFFFFF,&H00FFFFFF,&H2E000000,&H2E000000,-1,0,0,0,100,100,0.3,0,3,11,0,2,96,96,20,1",
    "Style: KeynoteTight,HarmonyOS Sans,24,&H00FFFFFF,&H00FFFFFF,&H2E000000,&H2E000000,-1,0,0,0,100,100,0.3,0,3,10,0,2,96,96,14,1",
    "",
    "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
  ];

  const events = [];
  for (const act of timelineActs) {
    const audio = audioById[act.id];
    const style = act.id === "scene-07" ? "KeynoteTight" : "Keynote";
    const baseStart = act.masterStartSec + act.audioOffsetInActSec;
    for (const cue of audio.subtitles || []) {
      const st = baseStart + cue.startSec;
      const en = Math.min(act.masterStartSec + act.durationSec - 0.08, baseStart + cue.endSec);
      if (en <= st + 0.15) continue;
      events.push(
        `Dialogue: 0,${formatAssTime(st)},${formatAssTime(en)},${style},,0,0,0,,{\\fad(120,120)}${escapeAssText(cue.text)}`
      );
    }
  }

  fs.writeFileSync(assPath, `${header.join("\n")}\n${events.join("\n")}\n`, "utf8");
}

function joinMasterVideosWithXfade(masterActs, joinedVideoPath) {
  const inputArgs = [];
  for (const act of masterActs) {
    inputArgs.push("-i", act.masterVideoPath);
  }

  const filterParts = masterActs.map(
    (_, idx) => `[${idx}:v]fps=${FPS},format=yuv420p,settb=AVTB[v${idx}]`
  );

  let prevLabel = "v0";
  let runningOffset = masterActs[0].durationSec;
  for (let i = 1; i < masterActs.length; i++) {
    const outLabel = i === masterActs.length - 1 ? "vfinal" : `vx${i}`;
    const offset = Math.max(0.1, runningOffset - XFADE_SEC);
    // Subtle dark cross-dissolve for Apple keynote chapter transitions
    const transition = i === 1 || i === 3 || i === 4 || i === 6 ? "fadeblack" : "fade";
    filterParts.push(
      `[${prevLabel}][v${i}]xfade=transition=${transition}:duration=${XFADE_SEC.toFixed(2)}:offset=${offset.toFixed(3)}[${outLabel}]`
    );
    prevLabel = outLabel;
    runningOffset = offset + masterActs[i].durationSec;
  }

  runFfmpeg([
    "-y",
    ...inputArgs,
    "-filter_complex",
    filterParts.join(";"),
    "-map",
    "[vfinal]",
    "-r",
    String(FPS),
    "-c:v",
    "libx264",
    "-crf",
    "15",
    "-preset",
    "fast",
    "-pix_fmt",
    "yuv420p",
    joinedVideoPath,
  ]);
  return probeDurationSec(joinedVideoPath);
}

function buildMasterAudioTrack(timelineActs, audioById, totalVideoDurSec, masterAudioPath) {
  const inputArgs = [];
  const filterParts = [];
  const mixLabels = [];

  for (let i = 0; i < timelineActs.length; i++) {
    const act = timelineActs[i];
    const audio = audioById[act.id];
    inputArgs.push("-i", path.join(ROOT_DIR, audio.audioPath));
    const delayMs = Math.max(0, Math.round((act.masterStartSec + act.audioOffsetInActSec) * 1000));
    filterParts.push(
      `[${i}:a]aformat=sample_rates=48000:channel_layouts=stereo,adelay=${delayMs}|${delayMs}[a${i}]`
    );
    mixLabels.push(`[a${i}]`);
  }

  filterParts.push(
    `${mixLabels.join("")}amix=inputs=${timelineActs.length}:duration=longest:dropout_transition=0:normalize=0,` +
      `apad=whole_dur=${totalVideoDurSec.toFixed(3)},` +
      `atrim=duration=${totalVideoDurSec.toFixed(3)},` +
      "loudnorm=I=-16:TP=-1.5:LRA=11[amaster]"
  );

  runFfmpeg([
    "-y",
    ...inputArgs,
    "-filter_complex",
    filterParts.join(";"),
    "-map",
    "[amaster]",
    "-ar",
    "48000",
    "-ac",
    "2",
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    masterAudioPath,
  ]);
}

function main() {
  fs.mkdirSync(MASTER_DIR, { recursive: true });
  const scenes = JSON.parse(fs.readFileSync(SCENES_PATH, "utf8"));
  const audioManifest = JSON.parse(fs.readFileSync(AUDIO_MANIFEST_PATH, "utf8"));
  const recordManifest = JSON.parse(fs.readFileSync(RECORD_MANIFEST_PATH, "utf8"));

  const audioById = Object.fromEntries(audioManifest.acts.map((a) => [a.id, a]));
  const masterActs = [];

  console.log("Mastering all 7 acts with 60fps Apple-eased macro punch-in zooms...");
  for (const entry of recordManifest.entries) {
    const audio = audioById[entry.id];
    const minRequired = audio.durationSec + (entry.introDurationSec || 0) + 0.25;
    const targetDurSec = Math.max(TARGET_ACT_DURATIONS[entry.id] || minRequired, minRequired);
    const outActPath = path.join(MASTER_DIR, `${entry.id}-master.mp4`);
    const { durationSec, audioOffsetInActSec } = buildMasterActVideo(
      entry,
      targetDurSec,
      outActPath
    );
    masterActs.push({
      id: entry.id,
      kind: entry.kind,
      masterVideoPath: outActPath,
      durationSec,
      audioOffsetInActSec,
    });
    console.log(
      `  ✓ ${entry.id} mastered (${durationSec.toFixed(2)}s · zooms: ${(entry.zooms || []).length})`
    );
  }

  // Compute exact timeline start offset for every act (accounting for xfade overlaps)
  let cursorSec = 0;
  for (let i = 0; i < masterActs.length; i++) {
    masterActs[i].masterStartSec = Number(cursorSec.toFixed(3));
    cursorSec += masterActs[i].durationSec - (i < masterActs.length - 1 ? XFADE_SEC : 0);
  }

  console.log("\nJoining 7 acts with crisp cross-dissolves...");
  const joinedVideoPath = path.join(MASTER_DIR, "joined-video.mp4");
  const totalVideoDur = joinMasterVideosWithXfade(masterActs, joinedVideoPath);

  console.log("Mixing & EBU R128 normalizing narration audio...");
  const masterAudioPath = path.join(MASTER_DIR, "master-audio.m4a");
  buildMasterAudioTrack(masterActs, audioById, totalVideoDur, masterAudioPath);

  console.log("Generating Apple Keynote centered bottom subtitles (.ass)...");
  writeAppleSubtitlesAss(masterActs, audioById, SUBTITLES_ASS_PATH);

  console.log(`Encoding final launch film -> ${path.relative(ROOT_DIR, FINAL_MP4_PATH)}...`);
  const escapedAss = SUBTITLES_ASS_PATH.replace(/\\/g, "\\\\").replace(/:/g, "\\:");
  runFfmpeg([
    "-y",
    "-i",
    joinedVideoPath,
    "-i",
    masterAudioPath,
    "-vf",
    `ass='${escapedAss}',fade=t=in:st=0:d=0.35,fade=t=out:st=${Math.max(0, totalVideoDur - 0.55).toFixed(3)}:d=0.55,scale=in_range=auto:out_range=tv,format=yuv420p`,
    "-map",
    "0:v:0",
    "-map",
    "1:a:0",
    "-c:v",
    "libx264",
    "-crf",
    "17",
    "-preset",
    "medium",
    "-pix_fmt",
    "yuv420p",
    "-color_range",
    "tv",
    "-colorspace",
    "bt709",
    "-color_primaries",
    "bt709",
    "-color_trc",
    "bt709",
    "-r",
    String(FPS),
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-movflags",
    "+faststart",
    "-shortest",
    FINAL_MP4_PATH,
  ]);

  const finalDur = probeDurationSec(FINAL_MP4_PATH);
  const sizeMb = (fs.statSync(FINAL_MP4_PATH).size / (1024 * 1024)).toFixed(2);
  console.log(`\n🎬 LAUNCH FILM COMPLETE!`);
  console.log(`   File:     ${path.relative(ROOT_DIR, FINAL_MP4_PATH)} (${sizeMb} MB)`);
  console.log(
    `   Duration: ${finalDur.toFixed(2)}s (${Math.floor(finalDur / 60)}m ${Math.round(finalDur % 60)}s) @ ${scenes.fps}fps 1280x720`
  );
}

main();
