/* global process, console, fetch, Buffer, setTimeout */
import { EdgeTTS } from "@andresaya/edge-tts";
import dotenv from "dotenv";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "../..");
const AUDIO_DIR = path.join(ROOT_DIR, "artifacts/demo-video/audio");
const SCENES_PATH = path.join(__dirname, "scenes.json");
const AUDIO_MANIFEST_PATH = path.join(ROOT_DIR, "artifacts/demo-video/audio-manifest.json");

dotenv.config({ path: path.join(ROOT_DIR, ".env") });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function runCmd(cmd, args) {
  return execFileSync(cmd, args, { stdio: ["ignore", "pipe", "pipe"], encoding: "utf8" });
}

function probeDurationSec(filePath) {
  const out = runCmd("ffprobe", [
    "-v",
    "error",
    "-show_entries",
    "format=duration",
    "-of",
    "default=noprint_wrappers=1:nokey=1",
    filePath,
  ]).trim();
  const val = Number.parseFloat(out);
  if (!Number.isFinite(val)) {
    throw new Error(`Could not probe duration for ${filePath}: "${out}"`);
  }
  return val;
}

function cleanSpeechText(rawText) {
  return rawText
    .replace(/\[CLICK\]/gi, "")
    .replace(/\[PAUSE\s+[0-9.]+s?\]/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function synthesizeWithOpenAI(text, voiceCfg, outPath) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;
  const models = [
    voiceCfg.openaiModel || "gpt-4o-mini-tts",
    voiceCfg.openaiFallbackModel || "tts-1-hd",
  ];
  for (const model of models) {
    const res = await fetch("https://api.openai.com/v1/audio/speech", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        voice: voiceCfg.openaiVoice || "onyx",
        input: text,
        response_format: "mp3",
      }),
    });
    if (res.ok) {
      const buf = Buffer.from(await res.arrayBuffer());
      fs.writeFileSync(outPath, buf);
      return { engine: `openai:${model}`, wordBoundaries: [] };
    }
  }
  return null;
}

async function synthesizeWithEdgeTts(text, voiceCfg, outPath) {
  const voice = voiceCfg.edgeVoice || "en-US-AndrewMultilingualNeural";
  const rate = voiceCfg.edgeRate || "+5%";
  let lastErr = null;
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      const tts = new EdgeTTS();
      await tts.synthesize(text, voice, { rate });
      fs.writeFileSync(outPath, tts.toBuffer());
      const rawBoundaries =
        typeof tts.getWordBoundaries === "function" ? tts.getWordBoundaries() : [];
      const wordBoundaries = rawBoundaries.map((w) => ({
        text: String(w.text || ""),
        startSec: Number(w.offset || 0) / 10_000_000,
        durationSec: Number(w.duration || 0) / 10_000_000,
      }));
      return { engine: `edge-tts:${voice}`, wordBoundaries };
    } catch (err) {
      lastErr = err;
      const delayMs = attempt * 3500;
      console.log(`    ↻ Edge TTS retry ${attempt}/5 after ${delayMs}ms (${err.message})`);
      await sleep(delayMs);
    }
  }
  throw lastErr;
}

function padAndNormalizeMp3(inPath, outPath, padStartSec, padEndSec) {
  const delayMs = Math.round(Math.max(0, padStartSec) * 1000);
  const filters = [];
  if (delayMs > 0) filters.push(`adelay=${delayMs}|${delayMs}`);
  if (padEndSec > 0) filters.push(`apad=pad_dur=${padEndSec.toFixed(3)}`);
  const af = filters.length > 0 ? filters.join(",") : "anull";

  runCmd("ffmpeg", [
    "-y",
    "-i",
    inPath,
    "-af",
    af,
    "-ar",
    "44100",
    "-ac",
    "1",
    "-c:a",
    "libmp3lame",
    "-b:a",
    "192k",
    outPath,
  ]);
}

function buildSubtitleTimeline(act, words, speechStartSec, totalDurationSec) {
  const cues = act.subtitles || [];
  if (cues.length === 0) return [];
  const norm = (s) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  const wordSeq = [];
  for (const w of words) {
    const tokens = norm(w.text).split(" ").filter(Boolean);
    for (const tok of tokens) {
      wordSeq.push({ ...w, norm: tok });
    }
  }

  const resolvedStarts = [];
  let cursor = 0;
  for (const cue of cues) {
    const matchWords = norm(cue.match).split(" ").filter(Boolean);
    let foundIdx = -1;
    for (let i = cursor; i <= wordSeq.length - matchWords.length; i++) {
      let ok = true;
      for (let j = 0; j < matchWords.length; j++) {
        if (!wordSeq[i + j].norm.startsWith(matchWords[j])) {
          ok = false;
          break;
        }
      }
      if (ok) {
        foundIdx = i;
        break;
      }
    }
    if (foundIdx >= 0) {
      resolvedStarts.push(wordSeq[foundIdx].startSec);
      cursor = foundIdx + 1;
    } else {
      resolvedStarts.push(null);
    }
  }

  const lastWordEnd =
    words.length > 0
      ? words[words.length - 1].startSec + words[words.length - 1].durationSec + 0.25
      : totalDurationSec - Math.max(0.25, (act.padEndSec || 0.6) - 0.15);
  const endBound = Math.min(totalDurationSec - 0.1, Math.max(speechStartSec + 0.6, lastWordEnd));

  return cues.map((cue, idx) => {
    const fallbackStart = speechStartSec + ((endBound - speechStartSec) * idx) / cues.length;
    const startSec = resolvedStarts[idx] ?? fallbackStart;
    const nextStart =
      idx + 1 < cues.length
        ? (resolvedStarts[idx + 1] ??
            speechStartSec + ((endBound - speechStartSec) * (idx + 1)) / cues.length) - 0.06
        : endBound;
    return {
      startSec: Number(Math.max(0, startSec).toFixed(3)),
      endSec: Number(Math.max(startSec + 0.4, nextStart).toFixed(3)),
      text: cue.text,
    };
  });
}

async function generateActAudio(act, voiceCfg) {
  const padStartSec = act.padStartSec ?? 0.25;
  const padEndSec = act.padEndSec ?? 0.65;
  const introOffsetSec = act.kineticIntro?.durationSec ?? 0;

  const rawPath = path.join(AUDIO_DIR, `_raw_${act.id}.mp3`);
  const outFile = path.join(AUDIO_DIR, `${act.id}.mp3`);
  const speechText = cleanSpeechText(act.ttsNarration || act.narration);

  let res = await synthesizeWithOpenAI(speechText, voiceCfg, rawPath);
  if (!res) {
    res = await synthesizeWithEdgeTts(speechText, voiceCfg, rawPath);
  }

  padAndNormalizeMp3(rawPath, outFile, padStartSec, padEndSec);
  fs.rmSync(rawPath, { force: true });

  const actualDurationSec = probeDurationSec(outFile);
  const shiftedWords = res.wordBoundaries.map((wb) => ({
    text: wb.text,
    startSec: Number((padStartSec + wb.startSec).toFixed(3)),
    durationSec: Number(wb.durationSec.toFixed(3)),
  }));
  const subtitles = buildSubtitleTimeline(act, shiftedWords, padStartSec, actualDurationSec);

  return {
    id: act.id,
    actNumber: act.actNumber,
    title: act.title,
    engine: res.engine,
    audioPath: path.relative(ROOT_DIR, outFile),
    durationSec: Number(actualDurationSec.toFixed(3)),
    introOffsetSec,
    words: shiftedWords,
    subtitles,
  };
}

async function main() {
  fs.mkdirSync(AUDIO_DIR, { recursive: true });
  const scenes = JSON.parse(fs.readFileSync(SCENES_PATH, "utf8"));
  const results = [];
  let totalSec = 0;

  console.log(`Generating Keynote narration for ${scenes.acts.length} acts...`);
  for (let i = 0; i < scenes.acts.length; i++) {
    const act = scenes.acts[i];
    if (i > 0) await sleep(1800);
    const info = await generateActAudio(act, scenes.voice);
    results.push(info);
    totalSec += info.durationSec;
    console.log(
      `  ✓ ${info.id} (${info.durationSec.toFixed(2)}s · ${info.words.length} words · ${info.engine})`
    );
  }

  const manifest = {
    generatedAt: new Date().toISOString(),
    totalAudioDurationSec: Number(totalSec.toFixed(3)),
    acts: results,
  };
  fs.writeFileSync(AUDIO_MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  console.log(
    `\nAudio manifest written -> ${path.relative(ROOT_DIR, AUDIO_MANIFEST_PATH)} (Total narration: ${totalSec.toFixed(2)}s)`
  );
}

main().catch((err) => {
  console.error("Audio generation failed:", err);
  process.exit(1);
});
