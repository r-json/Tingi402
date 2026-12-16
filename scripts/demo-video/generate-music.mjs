/* global console, Buffer */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "../..");
const OUT_PATH = path.join(ROOT_DIR, "artifacts/demo-video/music-bed.wav");

const SAMPLE_RATE = 48000;
const DURATION_SEC = 148;
const BPM = 104;
const BEAT_SEC = 60 / BPM;
const BAR_SEC = BEAT_SEC * 4;

// Warm, uplifting Apple Keynote progression: Dmaj9 -> Bm9 -> Gmaj9 -> A6/9
const CHORDS = [
  {
    bass: 73.42,
    pad: [146.83, 220.0, 277.18, 329.63, 369.99],
    arp: [293.66, 369.99, 440.0, 554.37, 659.25],
  },
  {
    bass: 61.74,
    pad: [123.47, 185.0, 220.0, 277.18, 293.66],
    arp: [246.94, 293.66, 369.99, 440.0, 554.37],
  },
  {
    bass: 98.0,
    pad: [146.83, 196.0, 246.94, 293.66, 369.99],
    arp: [293.66, 392.0, 493.88, 587.33, 739.99],
  },
  {
    bass: 110.0,
    pad: [164.81, 220.0, 277.18, 329.63, 369.99],
    arp: [329.63, 440.0, 554.37, 659.25, 739.99],
  },
];

const ARP_PATTERN = [0, 2, 1, 3, 2, 4, 3, 1];

function writeStereoWav(filePath, left, right, sampleRate) {
  const numSamples = left.length;
  const dataSize = numSamples * 4;
  const buf = Buffer.alloc(44 + dataSize);

  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(2, 22); // stereo
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(dataSize, 40);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const l = Math.max(-0.98, Math.min(0.98, left[i]));
    const r = Math.max(-0.98, Math.min(0.98, right[i]));
    buf.writeInt16LE(Math.round(l * 32767), offset);
    buf.writeInt16LE(Math.round(r * 32767), offset + 2);
    offset += 4;
  }

  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, buf);
}

function generateKeynoteScore() {
  const totalSamples = Math.floor(SAMPLE_RATE * DURATION_SEC);
  const left = new Float32Array(totalSamples);
  const right = new Float32Array(totalSamples);

  const twoPi = Math.PI * 2;
  const eighthSec = BEAT_SEC / 2;

  // Deterministic PRNG for soft brushed percussion texture
  let seed = 1337402;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed / 4294967296) * 2 - 1;
  };

  let lpL = 0;
  let lpR = 0;
  const alphaPad = 0.085;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    const barIdx = Math.floor(t / BAR_SEC);
    const chord = CHORDS[barIdx % CHORDS.length];
    const barPos = t - barIdx * BAR_SEC;

    // Smooth crossfade envelope across bar boundaries so chord changes glide without clicks
    const barEnv = Math.min(1, barPos / 0.18) * Math.min(1, Math.max(0, (BAR_SEC - barPos) / 0.14));

    // 1. Lush detuned warm analog synth pad (subtle stereo width)
    const lfo = 0.85 + 0.15 * Math.sin(twoPi * 0.22 * t);
    let padL = 0;
    let padR = 0;
    for (let k = 0; k < chord.pad.length; k++) {
      const f = chord.pad[k];
      const detune = k % 2 === 0 ? 1.0018 : 0.9982;
      const fundamentalL = Math.sin(twoPi * f * t);
      const fundamentalR = Math.sin(twoPi * f * detune * t + 0.35);
      const warmHarm = 0.18 * Math.sin(twoPi * f * 2 * t + 0.7);
      padL += fundamentalL + warmHarm;
      padR += fundamentalR + warmHarm;
    }
    padL = (padL / chord.pad.length) * 0.22 * barEnv * lfo;
    padR = (padR / chord.pad.length) * 0.22 * barEnv * lfo;

    // Gentle 1-pole low-pass warmth on pads
    lpL += alphaPad * (padL - lpL);
    lpR += alphaPad * (padR - lpR);

    // 2. Warm sub-bass pulse on beats 1 and 3 (enters smoothly after bar 1)
    const beatInBar = barPos / BEAT_SEC;
    let bassSample = 0;
    if (barIdx >= 1) {
      const beatFrac = beatInBar % 2;
      const bassEnv = Math.min(1, beatFrac / 0.03) * Math.exp(-beatFrac * 2.2);
      bassSample =
        (Math.sin(twoPi * chord.bass * t) + 0.22 * Math.sin(twoPi * chord.bass * 2 * t)) *
        0.16 *
        bassEnv;
    }

    // 3. Delicate Apple-style muted glass-marimba pluck pulse on 8th notes
    const eighthIdx = Math.floor(t / eighthSec);
    const eighthPos = t - eighthIdx * eighthSec;
    const noteIdx = ARP_PATTERN[eighthIdx % ARP_PATTERN.length];
    const arpFreq = chord.arp[noteIdx];
    const arpEnv = Math.min(1, eighthPos / 0.008) * Math.exp(-eighthPos * 9.5);
    const arpTone =
      (Math.sin(twoPi * arpFreq * t) +
        0.28 * Math.sin(twoPi * arpFreq * 2 * t) * Math.exp(-eighthPos * 18)) *
      0.085 *
      arpEnv;
    const pan = 0.5 + 0.28 * Math.sin(eighthIdx * 1.15);
    const arpL = arpTone * (1 - pan);
    const arpR = arpTone * pan;

    // 4. Ultra-soft brushed shaker micro-pulse on off-beats (enters after bar 2)
    let hatSample = 0;
    if (barIdx >= 2 && eighthIdx % 2 === 1) {
      const hatEnv = Math.exp(-eighthPos * 45);
      hatSample = rand() * 0.014 * hatEnv;
    }

    // Master fade-in (1.6s) and gentle fade-out (3.5s)
    const masterEnv = Math.min(1, t / 1.6) * Math.min(1, Math.max(0, (DURATION_SEC - t) / 3.5));

    left[i] = (lpL + bassSample + arpL + hatSample) * masterEnv;
    right[i] = (lpR + bassSample + arpR + hatSample) * masterEnv;
  }

  // Subtle stereo hall echo/reverb wash (320ms & 475ms tapped delay)
  const delayL = Math.floor(SAMPLE_RATE * 0.32);
  const delayR = Math.floor(SAMPLE_RATE * 0.475);
  for (let i = delayR; i < totalSamples; i++) {
    left[i] += right[i - delayL] * 0.22;
    right[i] += left[i - delayR] * 0.2;
  }

  writeStereoWav(OUT_PATH, left, right, SAMPLE_RATE);
  console.log(
    `✓ Synthesized Keynote ambient score -> ${path.relative(ROOT_DIR, OUT_PATH)} (${DURATION_SEC}s @ 48kHz stereo)`
  );
}

generateKeynoteScore();
