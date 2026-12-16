/* global process, console */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "../..");
const OUT_DIR = path.join(ROOT_DIR, "artifacts/demo-video");
const WORK_DIR = path.join(OUT_DIR, "founder-acts");
const RECORD_MANIFEST_PATH = path.join(OUT_DIR, "manifest.json");
const MUSIC_PATH = path.join(OUT_DIR, "music-bed.wav");
const FINAL_MP4_PATH = path.join(OUT_DIR, "tingi402-apple-launch.mp4");
const SUBTITLES_ASS_PATH = path.join(OUT_DIR, "founder-subtitles.ass");

const FOUNDER_VIDEO =
  process.env.FOUNDER_VIDEO ||
  path.join(ROOT_DIR, "demo/Recording from 2026-12-16 16-00-00.723254.mp4");

const FPS = 60;
const XFADE_SEC = 0.28;

// Exact silence-verified founder speech acts from Recording from 2026-12-16 16-00-00.723254.mp4
const FOUNDER_ACTS = [
  {
    id: "scene-01",
    kind: "cold-open",
    srcStart: 0.9,
    srcEnd: 19.75,
    heroCutOffsetSec: 10.25, // Cuts from founder on-camera to 60fps "Meet Tingi402." slam right at "Meet Tingi402"
    subtitles: [
      { s: 0.08, e: 2.15, text: "You built a great API." },
      { s: 2.85, e: 5.0, text: "But Stripe doesn't support your country—" },
      { s: 5.38, e: 9.7, text: "and nobody wants a $20 subscription just to try it once." },
      { s: 10.55, e: 12.3, text: "Meet Tingi402." },
      {
        s: 13.1,
        e: 18.6,
        text: "Pay-per-call billing and crash protection for APIs, powered by Stellar.",
      },
    ],
  },
  {
    id: "scene-02",
    kind: "live-pip",
    pipCorner: "bottom-right",
    stepBadge: "OVERVIEW · PHILIPPINE TINGI MODEL",
    srcStart: 20.0,
    srcEnd: 38.25,
    subtitles: [
      {
        s: 0.2,
        e: 5.05,
        text: "Inspired by Philippine tingi—paying only for the exact drop you use—",
      },
      { s: 5.5, e: 9.95, text: "Tingi402 lets any developer charge $0.01 per request," },
      { s: 10.5, e: 16.0, text: "auto-refund crashed jobs, and cash out to local QR rails." },
      { s: 16.25, e: 18.1, text: "In five lines of TypeScript." },
    ],
  },
  {
    id: "scene-03",
    kind: "live-pip-x402",
    pipCorner: "bottom-right",
    stepBadge: "STEP 1 · $0.01 PAY-PER-CALL",
    srcStart: 38.75,
    srcEnd: 59.75,
    subtitles: [
      { s: 0.1, e: 1.15, text: "Watch it live." },
      {
        s: 1.65,
        e: 6.85,
        text: "A customer calls our receipt scanner API and hits a $0.01 paywall.",
      },
      { s: 8.0, e: 12.85, text: "One click settles USDC on Stellar Testnet in ~5 seconds—" },
      { s: 12.95, e: 15.4, text: "with 0 XLM gas fees for the buyer." },
      {
        s: 16.25,
        e: 20.85,
        text: "The receipt unlocks, and our developer balance ticks up instantly.",
      },
    ],
  },
  {
    id: "scene-04",
    kind: "hybrid-pip-sla",
    pipCorner: "bottom-right",
    stepBadge: "STEP 2 · $1.00 CRASH ESCROW",
    introDurationSec: 2.0,
    srcStart: 60.0,
    srcEnd: 81.3,
    subtitles: [
      {
        s: 0.1,
        e: 5.55,
        text: "What about bigger $1.00 jobs? Strangers hesitate to prepay indie servers.",
      },
      {
        s: 6.55,
        e: 12.75,
        text: "With Trustless Work escrow built in, funds stay locked until your API succeeds.",
      },
      {
        s: 13.55,
        e: 21.05,
        text: "If your server crashes with a 500 error, Tingi402 triggers an automatic refund.",
      },
    ],
  },
  {
    id: "scene-05",
    kind: "hybrid-pip-gaian",
    pipCorner: "bottom-right",
    stepBadge: "STEP 3 · PHP CASH-OUT GUARD",
    introDurationSec: 2.0,
    srcStart: 82.55,
    srcEnd: 105.05,
    subtitles: [
      {
        s: 0.15,
        e: 8.6,
        text: "When you're ready to withdraw, Gaian converts USDC into Philippine Pesos via QRPh.",
      },
      { s: 9.8, e: 15.65, text: "Before anything is signed, Tingi402 checks 6 security rules—" },
      {
        s: 16.3,
        e: 22.3,
        text: "catching and blocking a tampered payout ID before a single cent leaves.",
      },
    ],
  },
  {
    id: "scene-06",
    kind: "live-pip",
    pipCorner: "bottom-left",
    stepBadge: "5-LINE SDK · CLI READY",
    srcStart: 106.0,
    srcEnd: 114.65,
    subtitles: [
      { s: 0.1, e: 4.4, text: "No custom smart contracts. No credit card gateways." },
      { s: 5.05, e: 8.5, text: "Just wrap your route in 5 lines of code and ship." },
    ],
  },
  {
    id: "scene-07",
    kind: "bento-finale",
    srcStart: 115.55,
    srcEnd: 124.2,
    tailHoldSec: 2.4,
    subtitles: [
      { s: 0.12, e: 4.4, text: "Five audited Stellar tools. One 5-line SDK." },
      { s: 5.1, e: 8.1, text: "Try Tingi402 live on Testnet today." },
    ],
  },
];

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
  if (!Number.isFinite(val)) throw new Error(`Invalid duration for ${filePath}`);
  return val;
}

function buildZoompanFilter(zooms) {
  const active = (zooms || []).filter((z) => z && z.zoom > 1.01 && z.endSec > z.startSec);
  if (active.length === 0) {
    return `fps=${FPS},scale=1280:720:flags=lanczos,setsar=1`;
  }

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

function escapeDrawtext(text) {
  return text.replace(/\\/g, "\\\\").replace(/:/g, "\\:").replace(/'/g, "\\'");
}

function buildThreeSegmentTimeMap(inPath, trimStart, segs, outPath) {
  // segs = [{ s, e, targetDur }, ...] relative to trimStart
  const fcParts = [];
  const labels = [];
  segs.forEach((seg, idx) => {
    const absS = trimStart + seg.s;
    const absE = trimStart + seg.e;
    const srcDur = Math.max(0.1, absE - absS);
    const scale = seg.targetDur / srcDur;
    fcParts.push(
      `[0:v]trim=start=${absS.toFixed(3)}:end=${absE.toFixed(3)},setpts=(PTS-STARTPTS)*${scale.toFixed(5)}[v${idx}]`
    );
    labels.push(`[v${idx}]`);
  });
  fcParts.push(`${labels.join("")}concat=n=${segs.length}:v=1:a=0,fps=${FPS}[vout]`);
  runFfmpeg([
    "-y",
    "-i",
    inPath,
    "-filter_complex",
    fcParts.join(";"),
    "-map",
    "[vout]",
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
    outPath,
  ]);
}

function ensureCircleMaskPng(size, outPath) {
  if (fs.existsSync(outPath)) return outPath;
  const r = size / 2 - 1;
  runFfmpeg([
    "-y",
    "-f",
    "lavfi",
    "-i",
    `color=c=black:s=${size}x${size}:d=0.04`,
    "-vf",
    `format=gray,geq=lum='clip((${r.toFixed(1)}-hypot(X-${(size / 2).toFixed(1)},Y-${(size / 2).toFixed(1)}))*160,0,255)'`,
    "-frames:v",
    "1",
    "-update",
    "1",
    outPath,
  ]);
  return outPath;
}

function overlayFounderPipAndBadge(bgVideoPath, act, actDurSec, outPath) {
  const pipSize = 156;
  const ringSize = pipSize + 6;
  const pipX = act.pipCorner === "bottom-left" ? 26 : 1280 - ringSize - 26;
  const pipY = 720 - ringSize - 58; // Sits cleanly above centered bottom subtitles!

  const faceMask = ensureCircleMaskPng(pipSize, path.join(WORK_DIR, `mask-${pipSize}.png`));
  const ringMask = ensureCircleMaskPng(ringSize, path.join(WORK_DIR, `mask-${ringSize}.png`));

  const badgeText = escapeDrawtext(act.stepBadge || "");
  const badgeFilter = badgeText
    ? `,drawtext=font='HarmonyOS Sans':text='${badgeText}':x=20:y=15:fontsize=12:fontcolor=#E2E8F0:box=1:boxcolor=#FA5D19@0.26:boxborderw=6`
    : "";

  const fc = [
    `[0:v]fps=${FPS},scale=1280:720:flags=lanczos,setsar=1,format=rgba${badgeFilter}[bg]`,
    `color=c=#FA5D19:s=${ringSize}x${ringSize}:d=${actDurSec.toFixed(3)},fps=${FPS},format=rgba[ring_col]`,
    `[2:v]format=gray[ring_m]`,
    `[ring_col][ring_m]alphamerge[ring]`,
    `[1:v]trim=start=${act.srcStart.toFixed(3)}:end=${act.srcEnd.toFixed(3)},setpts=PTS-STARTPTS,` +
      `fps=${FPS},crop=540:540:370:45,scale=${pipSize}:${pipSize}:flags=lanczos,` +
      `eq=contrast=1.06:saturation=1.06:brightness=0.02,format=rgba[face_sq]`,
    `[3:v]format=gray[face_m]`,
    `[face_sq][face_m]alphamerge[face]`,
    `[bg][ring]overlay=x=${pipX}:y=${pipY}:shortest=1[bg1]`,
    `[bg1][face]overlay=x=${pipX + 3}:y=${pipY + 3}:shortest=1,format=yuv420p[vout]`,
  ].join(";");

  runFfmpeg([
    "-y",
    "-i",
    bgVideoPath,
    "-i",
    FOUNDER_VIDEO,
    "-loop",
    "1",
    "-i",
    ringMask,
    "-loop",
    "1",
    "-i",
    faceMask,
    "-filter_complex",
    fc,
    "-map",
    "[vout]",
    "-r",
    String(FPS),
    "-t",
    actDurSec.toFixed(3),
    "-c:v",
    "libx264",
    "-crf",
    "15",
    "-preset",
    "fast",
    "-pix_fmt",
    "yuv420p",
    outPath,
  ]);
}

function buildAct01ColdOpen(act, kineticAct01Path, outPath) {
  const totalDur = act.srcEnd - act.srcStart;
  const camDur = act.heroCutOffsetSec;
  const heroDur = totalDur - camDur;
  const fadeDur = 0.3;

  // Part A: Founder speaking directly to camera with clean Apple Keynote kinetic callouts
  const camPart = path.join(WORK_DIR, "act01-cam.mp4");
  const camVf = [
    `trim=start=${act.srcStart.toFixed(3)}:end=${(act.srcStart + camDur + fadeDur).toFixed(3)}`,
    "setpts=PTS-STARTPTS",
    `fps=${FPS}`,
    "scale=1280:720:flags=lanczos",
    "eq=contrast=1.07:saturation=1.06:brightness=0.02",
    "vignette=PI/5",
    // Subtle top-left founder badge
    `drawtext=font='HarmonyOS Sans':text='TINGI402  ·  FOUNDER DEMO':x=32:y=26:fontsize=14:fontcolor=#E2E8F0:box=1:boxcolor=#000000@0.65:boxborderw=8`,
    // Beat-synced problem callout pills on right side of frame
    `drawtext=font='HarmonyOS Sans':text='1. Built a great API':x=910:y=110:fontsize=20:fontcolor=#FFFFFF:box=1:boxcolor=#0A0A0A@0.78:boxborderw=12:enable='between(t,0.1,9.9)'`,
    `drawtext=font='HarmonyOS Sans':text='2. Stripe says no':x=910:y=170:fontsize=20:fontcolor=#FDA4AF:box=1:boxcolor=#7F1D3A@0.85:boxborderw=12:enable='between(t,2.85,9.9)'`,
    `drawtext=font='HarmonyOS Sans':text='3. $20/mo kills signups':x=910:y=230:fontsize=20:fontcolor=#FED7AA:box=1:boxcolor=#0A0A0A@0.82:boxborderw=12:enable='between(t,5.4,9.9)'`,
    "format=yuv420p",
  ].join(",");

  runFfmpeg([
    "-y",
    "-i",
    FOUNDER_VIDEO,
    "-vf",
    camVf,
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
    camPart,
  ]);

  // Part B: 60fps OLED Kinetic Hero Slam ("Meet Tingi402.") starting right at Beat 4 (8.25s in act-01-kinetic.mp4)
  const heroPart = path.join(WORK_DIR, "act01-hero.mp4");
  const availHero = Math.max(0.5, probeDurationSec(kineticAct01Path) - 8.25);
  const padHero = Math.max(0, heroDur + fadeDur - availHero);
  const heroVf = [
    "trim=start=8.25",
    "setpts=PTS-STARTPTS",
    `fps=${FPS}`,
    "scale=1280:720:flags=lanczos",
    ...(padHero > 0.04 ? [`tpad=stop_mode=clone:stop_duration=${padHero.toFixed(3)}`] : []),
    `trim=duration=${(heroDur + fadeDur).toFixed(3)}`,
    "setpts=PTS-STARTPTS",
    "format=yuv420p",
  ].join(",");

  runFfmpeg([
    "-y",
    "-i",
    kineticAct01Path,
    "-vf",
    heroVf,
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
    heroPart,
  ]);

  runFfmpeg([
    "-y",
    "-i",
    camPart,
    "-i",
    heroPart,
    "-filter_complex",
    `[0:v][1:v]xfade=transition=fadeblack:duration=${fadeDur.toFixed(2)}:offset=${camDur.toFixed(3)}[vout]`,
    "-map",
    "[vout]",
    "-r",
    String(FPS),
    "-t",
    totalDur.toFixed(3),
    "-c:v",
    "libx264",
    "-crf",
    "15",
    "-preset",
    "fast",
    "-pix_fmt",
    "yuv420p",
    outPath,
  ]);
  fs.rmSync(camPart, { force: true });
  fs.rmSync(heroPart, { force: true });
  return { durationSec: probeDurationSec(outPath), audioOffsetInActSec: 0 };
}

function buildBeatLockedLiveAct(act, entry, outPath) {
  const actDur = act.srcEnd - act.srcStart;
  const inputPath = path.join(ROOT_DIR, entry.videoPath);
  const trimStart = entry.trimStartSec || 0;
  const rawAvail = (entry.trimEndSec || entry.rawDurationSec) - trimStart;

  const tmpMapped = path.join(WORK_DIR, `${act.id}-mapped.mp4`);
  const tmpZoomed = path.join(WORK_DIR, `${act.id}-zoomed.mp4`);
  let zooms = [];

  if (act.kind === "live-pip-x402") {
    // Beat-lock Act 03 to founder voice:
    // 0.0-7.5s: Locked $0.01 paywall -> 7.5-15.3s: Click & live Stellar x402 settlement -> 15.3-21.0s: Unlocked Jollibee receipt + +$0.01 balance!
    buildThreeSegmentTimeMap(
      inputPath,
      trimStart,
      [
        { s: 0, e: entry.clickTimeSec, targetDur: 7.5 },
        { s: entry.clickTimeSec, e: entry.unlockTimeSec, targetDur: 7.8 },
        { s: entry.unlockTimeSec, e: rawAvail, targetDur: Math.max(4.5, actDur - 15.3) },
      ],
      tmpMapped
    );
    zooms = [
      {
        startSec: 7.2,
        peakSec: 8.1,
        holdEndSec: 17.6,
        endSec: 18.3,
        zoom: 1.34,
        focusX: 0.3,
        focusY: 0.56,
      },
      {
        startSec: 18.4,
        peakSec: 19.0,
        holdEndSec: 20.5,
        endSec: 21.0,
        zoom: 1.3,
        focusX: 0.37,
        focusY: 0.16,
      },
    ];
  } else if (act.kind === "hybrid-pip-sla") {
    // Beat-lock Act 04 live segment (21.3s):
    // 0.0-6.2s: Healthy vs Crash cards -> 6.2-15.4s: Lock $1.00 + 500 Crash Detected -> 15.4-21.3s: Auto-Refunded ($1.00) + +$1.00 Refunded!
    buildThreeSegmentTimeMap(
      inputPath,
      trimStart,
      [
        { s: 0, e: entry.clickTimeSec, targetDur: 6.2 },
        { s: entry.clickTimeSec, e: entry.waitEndSec, targetDur: 9.2 },
        { s: entry.waitEndSec, e: rawAvail, targetDur: Math.max(4.5, actDur - 15.4) },
      ],
      tmpMapped
    );
    zooms = [
      {
        startSec: 15.6,
        peakSec: 16.4,
        holdEndSec: 20.2,
        endSec: 21.0,
        zoom: 1.32,
        focusX: 0.34,
        focusY: 0.62,
      },
    ];
  } else if (act.kind === "hybrid-pip-gaian") {
    // Beat-lock Act 05 live segment (22.5s):
    // 0.0-8.6s: $5.00 USDC -> ₱316.07 PHP + scroll -> 8.6-15.8s: 6/6 Safe shields -> 15.8-22.5s: Crimson Withdrawal Blocked! (GAIAN-PH-40508X)
    buildThreeSegmentTimeMap(
      inputPath,
      trimStart,
      [
        { s: 0, e: 8.65, targetDur: 8.6 },
        { s: 8.65, e: 17.2, targetDur: 7.2 },
        { s: 17.2, e: rawAvail, targetDur: Math.max(5.5, actDur - 15.8) },
      ],
      tmpMapped
    );
    zooms = [
      {
        startSec: 9.2,
        peakSec: 10.0,
        holdEndSec: 15.0,
        endSec: 15.6,
        zoom: 1.36,
        focusX: 0.34,
        focusY: 0.56,
      },
      {
        startSec: 16.4,
        peakSec: 17.2,
        holdEndSec: 21.6,
        endSec: 22.3,
        zoom: 1.36,
        focusX: 0.34,
        focusY: 0.58,
      },
    ];
  } else {
    // Acts 02 and 06: clean smooth time-fit to founder audio duration
    const scale = actDur / Math.max(1, rawAvail);
    buildThreeSegmentTimeMap(
      inputPath,
      trimStart,
      [{ s: 0, e: rawAvail, targetDur: actDur }],
      tmpMapped
    );
    zooms = (entry.zooms || []).map((z) => ({
      ...z,
      startSec: Number((z.startSec * scale).toFixed(3)),
      peakSec: Number((z.peakSec * scale).toFixed(3)),
      holdEndSec: Number((z.holdEndSec * scale).toFixed(3)),
      endSec: Number((z.endSec * scale).toFixed(3)),
    }));
  }

  // Apply 60fps Apple-eased macro zoom
  runFfmpeg([
    "-y",
    "-i",
    tmpMapped,
    "-vf",
    `${buildZoompanFilter(zooms)},trim=duration=${actDur.toFixed(3)},setpts=PTS-STARTPTS`,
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
    tmpZoomed,
  ]);

  // Overlay Founder circular PiP + top-left step context badge
  const tmpWithPip = path.join(WORK_DIR, `${act.id}-pip.mp4`);
  overlayFounderPipAndBadge(tmpZoomed, act, actDur, tmpWithPip);

  fs.rmSync(tmpMapped, { force: true });
  fs.rmSync(tmpZoomed, { force: true });

  // Prepend 2.0s OLED Kinetic Slam for Acts 04 and 05
  if (act.introDurationSec && entry.introVideoPath) {
    const introPath = path.join(ROOT_DIR, entry.introVideoPath);
    const introFade = 0.25;
    const introTrim = act.introDurationSec;
    const offset = Math.max(0.5, introTrim - introFade);
    runFfmpeg([
      "-y",
      "-i",
      introPath,
      "-i",
      tmpWithPip,
      "-filter_complex",
      `[0:v]trim=duration=${introTrim.toFixed(3)},setpts=PTS-STARTPTS,fps=${FPS},scale=1280:720:flags=lanczos,setsar=1,format=yuv420p[v0];` +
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
      outPath,
    ]);
    fs.rmSync(tmpWithPip, { force: true });
    return {
      durationSec: probeDurationSec(outPath),
      audioOffsetInActSec: Number(offset.toFixed(3)),
    };
  }

  fs.renameSync(tmpWithPip, outPath);
  return { durationSec: probeDurationSec(outPath), audioOffsetInActSec: 0 };
}

function buildAct07BentoFinale(act, entry, outPath) {
  const voiceDur = act.srcEnd - act.srcStart;
  const totalDur = voiceDur + (act.tailHoldSec || 2.4);
  const inputPath = path.join(ROOT_DIR, entry.videoPath);
  const inDur = probeDurationSec(inputPath);
  const padExtra = Math.max(0, totalDur - inDur);
  const vf = [
    `fps=${FPS}`,
    "scale=1280:720:flags=lanczos",
    "setsar=1",
    ...(padExtra > 0.04 ? [`tpad=stop_mode=clone:stop_duration=${padExtra.toFixed(3)}`] : []),
    `trim=duration=${totalDur.toFixed(3)}`,
    "setpts=PTS-STARTPTS",
    "format=yuv420p",
  ].join(",");

  runFfmpeg([
    "-y",
    "-i",
    inputPath,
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
    outPath,
  ]);
  return { durationSec: probeDurationSec(outPath), audioOffsetInActSec: 0.25 };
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

function buildMasterAudioWithMusic(masterActs, totalVideoDurSec, masterAudioPath) {
  // 1. Slice & assemble studio-mastered founder voice aligned to each act's exact masterStartSec + audioOffsetInActSec
  const voiceParts = [];
  const mixLabels = [];
  for (let i = 0; i < masterActs.length; i++) {
    const act = masterActs[i];
    const delayMs = Math.max(0, Math.round((act.masterStartSec + act.audioOffsetInActSec) * 1000));
    voiceParts.push(
      `[0:a]atrim=start=${act.srcStart.toFixed(3)}:end=${act.srcEnd.toFixed(3)},asetpts=PTS-STARTPTS,` +
        `afade=t=in:st=0:d=0.04,afade=t=out:st=${Math.max(0, act.srcEnd - act.srcStart - 0.05).toFixed(3)}:d=0.05,` +
        `aformat=sample_rates=48000:channel_layouts=stereo,adelay=${delayMs}|${delayMs}[va${i}]`
    );
    mixLabels.push(`[va${i}]`);
  }

  // Studio vocal chain: highpass -> gentle denoise -> warm presence EQ -> compression -> -16 LUFS loudnorm
  const vocalChain =
    `${mixLabels.join("")}amix=inputs=${masterActs.length}:duration=longest:dropout_transition=0:normalize=0,` +
    `apad=whole_dur=${totalVideoDurSec.toFixed(3)},atrim=duration=${totalVideoDurSec.toFixed(3)},` +
    "highpass=f=85,afftdn=nf=-28,equalizer=f=240:t=q:w=1.2:g=-2,equalizer=f=3200:t=q:w=1.2:g=2.5," +
    "acompressor=threshold=-22dB:ratio=3:attack=8:release=120:makeup=6," +
    "loudnorm=I=-16:TP=-1.5:LRA=9,asplit=2[voice_main][voice_sc]";

  // Background music track: trim to exact video length, warm -13dB base, sidechain-ducked cleanly under founder voice!
  const musicChain =
    `[1:a]atrim=duration=${totalVideoDurSec.toFixed(3)},asetpts=PTS-STARTPTS,` +
    `volume=0.22,afade=t=in:st=0:d=1.2,afade=t=out:st=${Math.max(0, totalVideoDurSec - 3.0).toFixed(3)}:d=3.0[music_base];` +
    `[music_base][voice_sc]sidechaincompress=threshold=0.02:ratio=4.5:attack=35:release=380:makeup=1[music_ducked];` +
    `[voice_main][music_ducked]amix=inputs=2:duration=first:dropout_transition=0:normalize=0,` +
    "alimiter=limit=0.95[amaster]";

  runFfmpeg([
    "-y",
    "-i",
    FOUNDER_VIDEO,
    "-i",
    MUSIC_PATH,
    "-filter_complex",
    `${voiceParts.join(";")};${vocalChain};${musicChain}`,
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

function writeFounderSubtitlesAss(masterActs, assPath) {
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
    "Style: Keynote,HarmonyOS Sans,25,&H00FFFFFF,&H00FFFFFF,&H2A000000,&H2A000000,-1,0,0,0,100,100,0.3,0,3,10,0,2,110,110,16,1",
    "Style: KeynoteTight,HarmonyOS Sans,24,&H00FFFFFF,&H00FFFFFF,&H2A000000,&H2A000000,-1,0,0,0,100,100,0.3,0,3,9,0,2,110,110,12,1",
    "",
    "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
  ];

  const events = [];
  for (const act of masterActs) {
    const style = act.id === "scene-07" ? "KeynoteTight" : "Keynote";
    const baseStart = act.masterStartSec + act.audioOffsetInActSec;
    for (const cue of act.subtitles || []) {
      const st = baseStart + cue.s;
      const en = Math.min(act.masterStartSec + act.durationSec - 0.08, baseStart + cue.e);
      if (en <= st + 0.15) continue;
      events.push(
        `Dialogue: 0,${formatAssTime(st)},${formatAssTime(en)},${style},,0,0,0,,{\\fad(100,100)}${escapeAssText(cue.text)}`
      );
    }
  }
  fs.writeFileSync(assPath, `${header.join("\n")}\n${events.join("\n")}\n`, "utf8");
}

function main() {
  if (!fs.existsSync(FOUNDER_VIDEO)) {
    throw new Error(`Founder recording not found at: ${FOUNDER_VIDEO}`);
  }
  if (!fs.existsSync(MUSIC_PATH)) {
    throw new Error(`Music bed not found at ${MUSIC_PATH}. Run "node generate-music.mjs" first.`);
  }

  fs.mkdirSync(WORK_DIR, { recursive: true });
  const recordManifest = JSON.parse(fs.readFileSync(RECORD_MANIFEST_PATH, "utf8"));
  const entryById = Object.fromEntries(recordManifest.entries.map((e) => [e.id, e]));

  const masterActs = [];
  console.log(
    "Mastering Founder Keynote Cut (beat-locked live app + Founder PiP + studio voice + music)..."
  );

  for (const act of FOUNDER_ACTS) {
    const entry = entryById[act.id];
    const outActPath = path.join(WORK_DIR, `${act.id}-founder.mp4`);
    let info;
    if (act.kind === "cold-open") {
      info = buildAct01ColdOpen(act, path.join(ROOT_DIR, entry.videoPath), outActPath);
    } else if (act.kind === "bento-finale") {
      info = buildAct07BentoFinale(act, entry, outActPath);
    } else {
      info = buildBeatLockedLiveAct(act, entry, outActPath);
    }
    masterActs.push({
      ...act,
      masterVideoPath: outActPath,
      durationSec: info.durationSec,
      audioOffsetInActSec: info.audioOffsetInActSec,
    });
    console.log(`  ✓ ${act.id} (${info.durationSec.toFixed(2)}s · ${act.stepBadge || act.kind})`);
  }

  let cursorSec = 0;
  for (let i = 0; i < masterActs.length; i++) {
    masterActs[i].masterStartSec = Number(cursorSec.toFixed(3));
    cursorSec += masterActs[i].durationSec - (i < masterActs.length - 1 ? XFADE_SEC : 0);
  }

  console.log("\nJoining 7 acts with crisp Keynote cross-dissolves...");
  const joinedVideoPath = path.join(WORK_DIR, "joined-founder-video.mp4");
  const totalVideoDur = joinMasterVideosWithXfade(masterActs, joinedVideoPath);

  console.log("Mastering founder voice + sidechain-ducked Keynote background music...");
  const masterAudioPath = path.join(WORK_DIR, "master-founder-audio.m4a");
  buildMasterAudioWithMusic(masterActs, totalVideoDur, masterAudioPath);

  console.log("Burning synced Keynote subtitles & encoding final 60fps MP4...");
  writeFounderSubtitlesAss(masterActs, SUBTITLES_ASS_PATH);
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
  console.log(`\n🎬 FOUNDER KEYNOTE LAUNCH FILM COMPLETE!`);
  console.log(`   File:     ${path.relative(ROOT_DIR, FINAL_MP4_PATH)} (${sizeMb} MB)`);
  console.log(
    `   Duration: ${finalDur.toFixed(2)}s (${Math.floor(finalDur / 60)}m ${Math.round(finalDur % 60)}s) @ ${FPS}fps 1280x720`
  );
}

main();
