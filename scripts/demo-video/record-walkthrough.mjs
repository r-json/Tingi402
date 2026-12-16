/* global process, console, document, window, setTimeout, clearTimeout, performance, requestAnimationFrame, Buffer, URLSearchParams */
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "../..");
const OUT_DIR = path.join(ROOT_DIR, "artifacts/demo-video");
const CLIPS_DIR = path.join(OUT_DIR, "clips");
const SCENES_PATH = path.join(__dirname, "scenes.json");
const AUDIO_MANIFEST_PATH = path.join(OUT_DIR, "audio-manifest.json");
const RECORD_MANIFEST_PATH = path.join(OUT_DIR, "manifest.json");
const KINETIC_HTML_URL = `file://${path.join(__dirname, "kinetic-stage.html")}`;

const VIEWPORT = { width: 1280, height: 720 };
const RECORD_SIZE = { width: 1280, height: 720 };
const BEZEL_TOP_PX = 44;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function resolveChromeExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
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
  return Number.isFinite(val) ? val : 0;
}

function findWordTimeMs(audioAct, phrase, fallbackMs) {
  const words = audioAct?.words || [];
  const norm = (s) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  const target = norm(phrase).split(" ").filter(Boolean);
  for (let i = 0; i <= words.length - target.length; i++) {
    let ok = true;
    for (let j = 0; j < target.length; j++) {
      if (!norm(words[i + j].text).startsWith(target[j])) {
        ok = false;
        break;
      }
    }
    if (ok) return Math.round(words[i].startSec * 1000);
  }
  return fallbackMs;
}

async function renderKineticClip(browser, { outFile, queryParams, durationSec, fps = 60 }) {
  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 2,
    colorScheme: "dark",
  });
  const page = await context.newPage();
  const qs = new URLSearchParams({
    ...queryParams,
    manual: "1",
    dur: String(Math.round(durationSec * 1000)),
  });
  await page.goto(`${KINETIC_HTML_URL}?${qs.toString()}`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);

  const cdp = await context.newCDPSession(page);
  const totalFrames = Math.max(1, Math.round(durationSec * fps));

  const ff = spawn(
    "ffmpeg",
    [
      "-y",
      "-f",
      "image2pipe",
      "-vcodec",
      "mjpeg",
      "-framerate",
      String(fps),
      "-i",
      "-",
      "-vf",
      "scale=1280:720:flags=lanczos",
      "-c:v",
      "libx264",
      "-crf",
      "15",
      "-preset",
      "fast",
      "-pix_fmt",
      "yuv420p",
      "-r",
      String(fps),
      outFile,
    ],
    { stdio: ["pipe", "ignore", "pipe"] }
  );

  let stderr = "";
  ff.stderr.on("data", (d) => {
    stderr += d.toString();
  });

  for (let f = 0; f < totalFrames; f++) {
    const tMs = (f / fps) * 1000;
    await page.evaluate((ms) => window.__setTime(ms), tMs);
    const { data } = await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 96 });
    const buf = Buffer.from(data, "base64");
    if (!ff.stdin.write(buf)) {
      await new Promise((resolve) => ff.stdin.once("drain", resolve));
    }
  }
  ff.stdin.end();

  await new Promise((resolve, reject) => {
    ff.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`FFmpeg kinetic encode failed (code ${code}): ${stderr.slice(-400)}`));
    });
  });

  await context.close();
  return probeDurationSec(outFile);
}

async function injectKeynoteChrome(page) {
  await page.addStyleTag({
    content: `
      html {
        background: #000000 !important;
        scroll-behavior: auto !important;
      }
      body {
        padding-top: ${BEZEL_TOP_PX}px !important;
        box-sizing: border-box !important;
      }
      header.sticky, div.sticky {
        top: ${BEZEL_TOP_PX}px !important;
      }
      #tingi-bezel-top {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        height: ${BEZEL_TOP_PX}px;
        background: #000000;
        z-index: 99990;
        pointer-events: none;
        display: flex;
        align-items: center;
        justify-content: center;
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      }
      #tingi-bezel-frame {
        position: fixed;
        inset: 0;
        box-shadow:
          inset 0 0 0 8px #000000,
          inset 0 ${BEZEL_TOP_PX}px 0 0 #000000;
        pointer-events: none;
        z-index: 99989;
      }
      #tingi-island {
        position: fixed;
        top: 5px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 99995;
        pointer-events: none;
        height: 33px;
        min-width: 240px;
        padding: 0 16px;
        border-radius: 999px;
        background: linear-gradient(180deg, #121216 0%, #050507 100%);
        border: 1px solid rgba(226, 232, 240, 0.18);
        box-shadow: 0 10px 28px -6px rgba(0, 0, 0, 0.85), inset 0 1px 0 rgba(255, 255, 255, 0.08);
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        font-family: "Inter", "HarmonyOS Sans", -apple-system, BlinkMacSystemFont, sans-serif;
        color: #f8fafc;
        transition: all 420ms cubic-bezier(0.16, 1, 0.3, 1);
      }
      #tingi-island[data-tone="amber"] {
        border-color: rgba(250, 93, 25, 0.55);
        box-shadow: 0 10px 28px -6px rgba(250, 93, 25, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.12);
      }
      #tingi-island[data-tone="emerald"] {
        border-color: rgba(52, 211, 153, 0.6);
        background: linear-gradient(180deg, #072219 0%, #04130e 100%);
        box-shadow: 0 10px 28px -6px rgba(16, 185, 129, 0.45), inset 0 1px 0 rgba(167, 243, 208, 0.16);
      }
      #tingi-island[data-tone="crimson"] {
        border-color: rgba(244, 63, 94, 0.72);
        background: linear-gradient(180deg, #2d0914 0%, #150409 100%);
        box-shadow: 0 10px 28px -6px rgba(244, 63, 94, 0.55), inset 0 1px 0 rgba(253, 164, 175, 0.18);
      }
      #tingi-island-dot {
        width: 8px;
        height: 8px;
        border-radius: 999px;
        background: #fa5d19;
        flex-shrink: 0;
        transition: background 320ms ease, box-shadow 320ms ease;
      }
      #tingi-island[data-tone="emerald"] #tingi-island-dot {
        background: #34d399;
        box-shadow: 0 0 10px rgba(52, 211, 153, 0.9);
      }
      #tingi-island[data-tone="crimson"] #tingi-island-dot {
        background: #fb7185;
        box-shadow: 0 0 10px rgba(244, 63, 94, 0.95);
      }
      #tingi-island[data-tone="cyan"] #tingi-island-dot {
        background: #7dd3fc;
        box-shadow: 0 0 10px rgba(125, 211, 252, 0.9);
      }
      #tingi-island-label {
        font-size: 12px;
        font-weight: 600;
        letter-spacing: -0.01em;
        white-space: nowrap;
      }
      #tingi-island-tag {
        font-family: "JetBrains Mono", "Adwaita Mono", monospace;
        font-size: 10px;
        font-weight: 600;
        padding: 2px 7px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.08);
        color: #cbd5e1;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        white-space: nowrap;
      }
      #tingi-cursor {
        position: fixed;
        top: 0;
        left: 0;
        width: 24px;
        height: 24px;
        margin-left: -12px;
        margin-top: -12px;
        border-radius: 999px;
        background: rgba(250, 93, 25, 0.22);
        border: 2px solid #fa5d19;
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35), 0 0 0 2px rgba(255, 255, 255, 0.85);
        pointer-events: none;
        z-index: 99999;
        opacity: 0;
        transform: translate3d(640px, 360px, 0) scale(1);
        transition:
          transform 580ms cubic-bezier(0.16, 1, 0.3, 1),
          opacity 240ms ease;
      }
      #tingi-cursor.clicking {
        transform-origin: center;
        background: rgba(250, 93, 25, 0.55);
      }
      #tingi-ripple {
        position: fixed;
        top: 0;
        left: 0;
        width: 44px;
        height: 44px;
        margin-left: -22px;
        margin-top: -22px;
        border-radius: 999px;
        border: 2px solid #fa5d19;
        pointer-events: none;
        z-index: 99998;
        opacity: 0;
        transform: translate3d(0, 0, 0) scale(0.4);
      }
      #tingi-ripple.pop {
        animation: tingiRipple 520ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
      }
      @keyframes tingiRipple {
        0% { opacity: 0.9; transform: translate3d(var(--rx), var(--ry), 0) scale(0.45); }
        100% { opacity: 0; transform: translate3d(var(--rx), var(--ry), 0) scale(1.65); }
      }
    `,
  });

  await page.evaluate(() => {
    if (document.getElementById("tingi-island")) return;
    const top = document.createElement("div");
    top.id = "tingi-bezel-top";
    const frame = document.createElement("div");
    frame.id = "tingi-bezel-frame";
    const island = document.createElement("div");
    island.id = "tingi-island";
    island.dataset.tone = "amber";
    island.innerHTML =
      '<span id="tingi-island-dot"></span><span id="tingi-island-label">Tingi402 · Live on Stellar Testnet</span><span id="tingi-island-tag">LIVE</span>';
    const cursor = document.createElement("div");
    cursor.id = "tingi-cursor";
    const ripple = document.createElement("div");
    ripple.id = "tingi-ripple";
    document.body.append(frame, top, island, ripple, cursor);
  });
}

async function setIsland(page, label, { tone = "amber", tag = "TESTNET" } = {}) {
  await page.evaluate(
    ({ labelText, toneVal, tagText }) => {
      const el = document.getElementById("tingi-island");
      const lbl = document.getElementById("tingi-island-label");
      const tg = document.getElementById("tingi-island-tag");
      if (!el || !lbl || !tg) return;
      el.dataset.tone = toneVal;
      lbl.textContent = labelText;
      tg.textContent = tagText;
    },
    { labelText: label, toneVal: tone, tagText: tag }
  );
}

async function moveCursorTo(page, x, y) {
  await page.evaluate(
    ({ cx, cy }) => {
      const c = document.getElementById("tingi-cursor");
      if (!c) return;
      c.style.opacity = "1";
      c.style.transform = `translate3d(${cx}px, ${cy}px, 0) scale(1)`;
    },
    { cx: x, cy: y }
  );
}

async function hideCursor(page) {
  await page.evaluate(() => {
    const c = document.getElementById("tingi-cursor");
    if (c) c.style.opacity = "0";
  });
}

async function pulseClickAt(page, x, y) {
  await page.evaluate(
    ({ cx, cy }) => {
      const c = document.getElementById("tingi-cursor");
      const r = document.getElementById("tingi-ripple");
      if (c) {
        c.classList.add("clicking");
        c.style.transform = `translate3d(${cx}px, ${cy}px, 0) scale(0.84)`;
        setTimeout(() => {
          c.classList.remove("clicking");
          c.style.transform = `translate3d(${cx}px, ${cy}px, 0) scale(1)`;
        }, 180);
      }
      if (r) {
        r.style.setProperty("--rx", `${cx}px`);
        r.style.setProperty("--ry", `${cy}px`);
        r.classList.remove("pop");
        void r.offsetWidth;
        r.classList.add("pop");
      }
    },
    { cx: x, cy: y }
  );
}

async function smoothScrollTo(page, targetY, durationMs = 1800) {
  await page.evaluate(
    ({ y, dur }) =>
      new Promise((resolve) => {
        const startY = window.scrollY;
        const delta = y - startY;
        const t0 = performance.now();
        const ease = (p) => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p));
        function step(now) {
          const p = Math.min(1, (now - t0) / dur);
          window.scrollTo(0, startY + delta * ease(p));
          if (p < 1) requestAnimationFrame(step);
          else resolve();
        }
        requestAnimationFrame(step);
      }),
    { y: targetY, dur: durationMs }
  );
}

async function getElementCenterNorm(locator) {
  const box = await locator.boundingBox();
  if (!box) return { x: 640, y: 360, nx: 0.5, ny: 0.5 };
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  return {
    x,
    y,
    nx: Number(Math.max(0.15, Math.min(0.85, x / VIEWPORT.width)).toFixed(4)),
    ny: Number(Math.max(0.15, Math.min(0.85, y / VIEWPORT.height)).toFixed(4)),
  };
}

async function startRecordedSession(browser, url) {
  const rawDir = path.join(CLIPS_DIR, "_raw_webm");
  fs.mkdirSync(rawDir, { recursive: true });
  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 2,
    recordVideo: { dir: rawDir, size: RECORD_SIZE },
  });
  const page = await context.newPage();
  const startedAt = Date.now();
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector("h1, main, header", { timeout: 25000 });
  await page.evaluate(() => document.fonts.ready);
  await injectKeynoteChrome(page);
  await sleep(450);
  const readySec = (Date.now() - startedAt) / 1000;
  return {
    context,
    page,
    elapsed: () => Number(((Date.now() - startedAt) / 1000).toFixed(3)),
    readySec: Number(readySec.toFixed(3)),
    async finish(outWebmPath) {
      const video = page.video();
      await context.close();
      const recordedPath = await video.path();
      fs.renameSync(recordedPath, outWebmPath);
      return probeDurationSec(outWebmPath);
    },
  };
}

async function recordAct02Landing(browser, baseUrl, targetDurSec) {
  console.log("  ● Recording Act 02 (Live Landing Page /)...");
  const s = await startRecordedSession(browser, `${baseUrl}/`);
  const zooms = [];
  const trimStartSec = Number((s.readySec + 0.3).toFixed(3));
  await setIsland(s.page, "tingi402.vercel.app · Stripe for APIs", { tone: "amber", tag: "LIVE" });
  await sleep(1300);

  // Macro punch-in onto pnpm add @tingi402/middleware install pill
  const installPill = s.page.locator('code:has-text("pnpm add @tingi402/middleware")').first();
  const installPos = await getElementCenterNorm(installPill);
  await moveCursorTo(s.page, installPos.x, installPos.y);
  const tInstall = s.elapsed() - trimStartSec;
  zooms.push({
    label: "install-pill",
    startSec: Number(Math.max(0.2, tInstall - 0.15).toFixed(3)),
    peakSec: Number((tInstall + 0.6).toFixed(3)),
    holdEndSec: Number((tInstall + 2.0).toFixed(3)),
    endSec: Number((tInstall + 2.75).toFixed(3)),
    zoom: 1.32,
    focusX: installPos.nx,
    focusY: installPos.ny,
  });
  await sleep(2850);
  await hideCursor(s.page);

  // Smooth inertial scroll to Before vs After (#why-it-exists)
  const whyY = await s.page.evaluate(() => {
    const el = document.getElementById("why-it-exists");
    return el ? Math.max(0, el.getBoundingClientRect().top + window.scrollY - 58) : 780;
  });
  await setIsland(s.page, "Before vs. After · Philippine Tingi Model", {
    tone: "cyan",
    tag: "$0.01 / CALL",
  });
  await smoothScrollTo(s.page, whyY, 1500);
  await sleep(2400);

  // Scroll into pure-black Developer Experience showcase
  const devExY = await s.page.evaluate(() => {
    const el = document.getElementById("developer-experience");
    return el ? Math.max(0, el.getBoundingClientRect().top + window.scrollY - 52) : 2300;
  });
  await setIsland(s.page, "5-Line TypeScript · Instant Testnet Sandbox", {
    tone: "amber",
    tag: "DEV EX",
  });
  await smoothScrollTo(s.page, devExY, 1650);

  const elapsedNow = s.elapsed() - trimStartSec;
  const remainingMs = Math.max(4200, Math.round((targetDurSec - elapsedNow + 0.6) * 1000));
  await sleep(remainingMs);

  const outPath = path.join(CLIPS_DIR, "act-02-live.webm");
  const rawDur = await s.finish(outPath);
  return {
    id: "scene-02",
    videoPath: path.relative(ROOT_DIR, outPath),
    rawDurationSec: rawDur,
    trimStartSec,
    trimEndSec: Number(Math.min(rawDur, trimStartSec + targetDurSec).toFixed(3)),
    zooms,
  };
}

async function recordAct03Step1(browser, baseUrl, targetDurSec) {
  console.log("  ● Recording Act 03 (Live /console Step 1 · Stellar x402 $0.01)...");
  const s = await startRecordedSession(browser, `${baseUrl}/console?step=1`);
  const zooms = [];

  // Wait for live balance pill to hydrate with real Testnet USDC
  await s.page.waitForSelector("text=Your API Earnings", { timeout: 15000 });
  await s.page
    .waitForFunction(() => !document.body.innerText.includes("— USDC"), { timeout: 9000 })
    .catch(() => {});
  await sleep(600);
  await setIsland(s.page, "Locked · $0.01 Required", { tone: "amber", tag: "HTTP 402" });
  const trimStartSec = Number((s.elapsed() + 0.1).toFixed(3));
  await sleep(2200);

  const payBtn = s.page.locator('button:has-text("Pay $0.01 & Unlock Receipt")').first();
  await payBtn.scrollIntoViewIfNeeded();
  await sleep(300);
  const payPos = await getElementCenterNorm(payBtn);
  await moveCursorTo(s.page, payPos.x, payPos.y);
  await sleep(650);

  const clickTimeSec = Number((s.elapsed() - trimStartSec).toFixed(3));
  await pulseClickAt(s.page, payPos.x, payPos.y);
  await setIsland(s.page, "Settling $0.01 USDC · Stellar x402...", {
    tone: "amber",
    tag: "0 XLM GAS",
  });
  const tBeforePay = Date.now();
  await payBtn.click();

  // Wait dynamically for live Stellar Testnet settlement!
  await s.page.waitForSelector("text=Receipt Unlocked", { timeout: 55000 });
  const badgeTime = await s.page
    .evaluate(() => {
      const m = document.body.innerText.match(/(\d+\.\d+)s\s*·\s*\$0 gas/);
      return m ? m[1] : null;
    })
    .catch(() => null);
  const settledSec = badgeTime || ((Date.now() - tBeforePay) / 1000).toFixed(1);
  const unlockTimeSec = Number((s.elapsed() - trimStartSec).toFixed(3));
  await setIsland(s.page, `Settled in ${settledSec}s · 0 XLM Gas ✓`, {
    tone: "emerald",
    tag: "200 OK",
  });

  // Zoom 1: Macro punch-in on click & live unlock
  zooms.push({
    label: "x402-click-unlock",
    startSec: Number(Math.max(0.2, clickTimeSec - 0.15).toFixed(3)),
    peakSec: Number((clickTimeSec + 0.65).toFixed(3)),
    holdEndSec: Number((unlockTimeSec + 2.4).toFixed(3)),
    endSec: Number((unlockTimeSec + 3.2).toFixed(3)),
    zoom: 1.35,
    focusX: payPos.nx,
    focusY: Number(Math.min(0.75, payPos.ny).toFixed(4)),
  });

  await sleep(2600);

  // Move cursor gently to Verify on Stellar Expert & highlight top-bar +$0.01 balance
  const explorerBtn = s.page.locator('a:has-text("Verify on Stellar Expert")').first();
  const expPos = await getElementCenterNorm(explorerBtn);
  await moveCursorTo(s.page, expPos.x, expPos.y);

  const earningsEl = s.page.locator("text=Your API Earnings").first();
  const earnPos = await getElementCenterNorm(earningsEl);
  const tEarnPan = Number((s.elapsed() - trimStartSec).toFixed(3));
  zooms.push({
    label: "earnings-delta",
    startSec: Number((tEarnPan + 0.15).toFixed(3)),
    peakSec: Number((tEarnPan + 0.85).toFixed(3)),
    holdEndSec: Number((tEarnPan + 2.4).toFixed(3)),
    endSec: Number((tEarnPan + 3.1).toFixed(3)),
    zoom: 1.32,
    focusX: earnPos.nx,
    focusY: Number(Math.max(0.16, earnPos.ny).toFixed(4)),
  });

  await sleep(3400);
  await hideCursor(s.page);

  const elapsedSoFar = s.elapsed() - trimStartSec;
  if (elapsedSoFar < targetDurSec + 0.4) {
    await sleep(Math.round((targetDurSec + 0.4 - elapsedSoFar) * 1000));
  }

  const outPath = path.join(CLIPS_DIR, "act-03-live.webm");
  const rawDur = await s.finish(outPath);
  console.log(`    ✓ Step 1 settled live on Testnet in ${settledSec}s`);
  return {
    id: "scene-03",
    videoPath: path.relative(ROOT_DIR, outPath),
    rawDurationSec: rawDur,
    trimStartSec,
    trimEndSec: rawDur,
    settledSec: Number(settledSec),
    clickTimeSec,
    unlockTimeSec,
    zooms,
  };
}

async function recordAct04Step2(browser, baseUrl) {
  console.log("  ● Recording Act 04 (Live /console Step 2 · Trustless Work 500 Auto-Refund)...");
  const s = await startRecordedSession(browser, `${baseUrl}/console?step=2`);
  const zooms = [];

  await s.page.waitForSelector('button:has-text("My API Works (200 OK)")', { timeout: 15000 });
  await sleep(800);
  await setIsland(s.page, "Trustless Work Escrow · $1.00 Ready", {
    tone: "amber",
    tag: "SOROBAN",
  });
  const trimStartSec = Number((s.elapsed() + 0.1).toFixed(3));

  // Highlight Scenario A (200 OK release) briefly
  const healthyBtn = s.page.locator('button:has-text("My API Works (200 OK)")').first();
  const healthyPos = await getElementCenterNorm(healthyBtn);
  await moveCursorTo(s.page, healthyPos.x, healthyPos.y);
  await sleep(1900);

  // Switch to Scenario B (500 Server Crash)
  const crashCard = s.page.locator('button:has-text("My Server Crashes (500 Error)")').first();
  const crashPos = await getElementCenterNorm(crashCard);
  await moveCursorTo(s.page, crashPos.x, crashPos.y);
  await sleep(550);
  await pulseClickAt(s.page, crashPos.x, crashPos.y);
  await crashCard.click();
  await sleep(750);

  // Click Run Scenario B (Auto-Refund $1.00)
  const runBtn = s.page.locator('button:has-text("Run Scenario B (Auto-Refund $1.00)")').first();
  const runPos = await getElementCenterNorm(runBtn);
  await moveCursorTo(s.page, runPos.x, runPos.y);
  await sleep(550);

  const clickTimeSec = Number((s.elapsed() - trimStartSec).toFixed(3));
  await pulseClickAt(s.page, runPos.x, runPos.y);
  await setIsland(s.page, "Escrow Locked $1.00 · Trustless Work", {
    tone: "amber",
    tag: "LOCKED",
  });
  await runBtn.click();
  const waitStartSec = Number((s.elapsed() - trimStartSec).toFixed(3));

  // Mid-way Dynamic Island update to show 500 Crash detection while Soroban dispute runs
  let settled = false;
  const midTimer = setTimeout(() => {
    if (!settled) {
      setIsland(s.page, "500 Crash Detected · Resolving Dispute", {
        tone: "crimson",
        tag: "500 ERROR",
      }).catch(() => {});
    }
  }, 8500);

  try {
    await s.page.waitForSelector("text=Auto-Refunded ($1.00)", { timeout: 90000 });
  } finally {
    settled = true;
    clearTimeout(midTimer);
  }

  const waitEndSec = Number((s.elapsed() - trimStartSec).toFixed(3));
  await setIsland(s.page, "Auto-Refunded $1.00 ✓", { tone: "emerald", tag: "REFUNDED" });

  // Scroll gently to reveal Money Journey + What Happens Step-by-Step verified txs
  const flowHeading = s.page.locator("text=Money Journey").first();
  const flowPos = await getElementCenterNorm(flowHeading);
  await smoothScrollTo(s.page, 175, 700);
  await sleep(450);

  const revealSec = Number((s.elapsed() - trimStartSec).toFixed(3));
  zooms.push({
    label: "sla-refund-reveal",
    startSec: Number(Math.max(0.2, revealSec - 0.1).toFixed(3)),
    peakSec: Number((revealSec + 0.65).toFixed(3)),
    holdEndSec: Number((revealSec + 3.2).toFixed(3)),
    endSec: Number((revealSec + 4.0).toFixed(3)),
    zoom: 1.32,
    focusX: 0.34,
    focusY: Number(Math.max(0.32, Math.min(0.62, flowPos.ny)).toFixed(4)),
  });

  await hideCursor(s.page);
  await sleep(4400);

  const outPath = path.join(CLIPS_DIR, "act-04-live.webm");
  const rawDur = await s.finish(outPath);
  console.log(
    `    ✓ Step 2 live Soroban 500 auto-refund settled in ${(waitEndSec - waitStartSec).toFixed(1)}s`
  );
  return {
    id: "scene-04",
    videoPath: path.relative(ROOT_DIR, outPath),
    rawDurationSec: rawDur,
    trimStartSec,
    trimEndSec: rawDur,
    clickTimeSec,
    waitStartSec,
    waitEndSec,
    zooms,
  };
}

async function recordAct05Step3(browser, baseUrl, targetDurSec) {
  console.log("  ● Recording Act 05 (Live /console Step 3 · Gaian v2 QRPh & 6/6 Guard)...");
  const s = await startRecordedSession(browser, `${baseUrl}/console?step=3`);
  const zooms = [];

  await s.page.waitForSelector('button:has-text("Test Clean Withdrawal (Safe)")', {
    timeout: 15000,
  });
  await s.page
    .waitForFunction(() => document.body.innerText.includes("1 USDC = ₱"), { timeout: 9000 })
    .catch(() => {});
  await sleep(600);
  await setIsland(s.page, "Gaian v2 · $5.00 USDC → PHP (QRPh)", {
    tone: "cyan",
    tag: "LIVE FX",
  });
  const trimStartSec = Number((s.elapsed() + 0.1).toFixed(3));
  await sleep(1300);

  // Load sample Philippine QRPh merchant code (keep top conversion box clearly visible first)
  const sampleBtn = s.page.locator('button:has-text("Load Sample PH Merchant QR")').first();
  const samplePos = await getElementCenterNorm(sampleBtn);
  await moveCursorTo(s.page, samplePos.x, samplePos.y);
  await sleep(650);
  await pulseClickAt(s.page, samplePos.x, samplePos.y);
  await sampleBtn.click();
  await sleep(1600);

  // Scroll directly to Built-In Safety Guard so buttons, outcome banner, diff box & all 6 shields are dead-center!
  const guardY = await s.page.evaluate(() => {
    const heading = Array.from(document.querySelectorAll("h2")).find((el) =>
      el.textContent?.includes("Built-In Safety Guard")
    );
    return heading ? Math.max(0, heading.getBoundingClientRect().top + window.scrollY - 120) : 560;
  });
  await smoothScrollTo(s.page, guardY, 900);
  await sleep(350);

  // Click Test Clean Withdrawal (Safe)
  const cleanBtn = s.page.locator('button:has-text("Test Clean Withdrawal (Safe)")').first();
  const cleanPos = await getElementCenterNorm(cleanBtn);
  await moveCursorTo(s.page, cleanPos.x, cleanPos.y);
  await sleep(500);

  const cleanClickSec = Number((s.elapsed() - trimStartSec).toFixed(3));
  await pulseClickAt(s.page, cleanPos.x, cleanPos.y);
  await setIsland(s.page, "Inspecting 6 Pre-Sign XDR Rules...", {
    tone: "amber",
    tag: "AUDITING",
  });
  await cleanBtn.click();

  await s.page.waitForSelector("text=Safe to Confirm (6/6 Safety Rules Passed)", {
    timeout: 30000,
  });
  // Keep SecurityPolicyCard cleanly centered after CalmSandboxNotice inserts above it
  const guardYAfterClean = await s.page.evaluate(() => {
    const heading = Array.from(document.querySelectorAll("h2")).find((el) =>
      el.textContent?.includes("Built-In Safety Guard")
    );
    return heading ? Math.max(0, heading.getBoundingClientRect().top + window.scrollY - 115) : 640;
  });
  await smoothScrollTo(s.page, guardYAfterClean, 450);

  const cleanDoneSec = Number((s.elapsed() - trimStartSec).toFixed(3));
  await setIsland(s.page, "6/6 Safety Rules Passed · Safe to Sign ✓", {
    tone: "emerald",
    tag: "6/6 PASS",
  });

  zooms.push({
    label: "gaian-clean-6-of-6",
    startSec: Number(Math.max(0.2, cleanClickSec - 0.05).toFixed(3)),
    peakSec: Number((cleanDoneSec + 0.55).toFixed(3)),
    holdEndSec: Number((cleanDoneSec + 2.4).toFixed(3)),
    endSec: Number((cleanDoneSec + 3.1).toFixed(3)),
    zoom: 1.38,
    focusX: 0.34,
    focusY: 0.56,
  });

  await sleep(3300);

  // Click Simulate Hacker Attack (Swap Order ID)
  const attackBtn = s.page
    .locator('button:has-text("Simulate Hacker Attack (Swap Order ID)")')
    .first();
  const attackPos = await getElementCenterNorm(attackBtn);
  await moveCursorTo(s.page, attackPos.x, attackPos.y);
  await sleep(550);

  const attackClickSec = Number((s.elapsed() - trimStartSec).toFixed(3));
  await pulseClickAt(s.page, attackPos.x, attackPos.y);
  await attackBtn.click();

  await s.page.waitForSelector("text=Withdrawal Blocked!", { timeout: 30000 });
  const guardYAfterAttack = await s.page.evaluate(() => {
    const heading = Array.from(document.querySelectorAll("h2")).find((el) =>
      el.textContent?.includes("Built-In Safety Guard")
    );
    return heading ? Math.max(0, heading.getBoundingClientRect().top + window.scrollY - 112) : 650;
  });
  await smoothScrollTo(s.page, guardYAfterAttack, 400);

  const attackDoneSec = Number((s.elapsed() - trimStartSec).toFixed(3));
  await setIsland(s.page, "BLOCKED · Tampered Order ID Caught", {
    tone: "crimson",
    tag: "BLOCKED",
  });

  zooms.push({
    label: "gaian-attack-blocked",
    startSec: Number(Math.max(0.2, attackClickSec - 0.05).toFixed(3)),
    peakSec: Number((attackDoneSec + 0.55).toFixed(3)),
    holdEndSec: Number((attackDoneSec + 3.8).toFixed(3)),
    endSec: Number((attackDoneSec + 4.5).toFixed(3)),
    zoom: 1.38,
    focusX: 0.34,
    focusY: 0.58,
  });

  await hideCursor(s.page);
  await sleep(4200);

  const elapsedNow = s.elapsed() - trimStartSec;
  if (elapsedNow < targetDurSec + 0.4) {
    await sleep(Math.round((targetDurSec + 0.4 - elapsedNow) * 1000));
  }

  const outPath = path.join(CLIPS_DIR, "act-05-live.webm");
  const rawDur = await s.finish(outPath);
  console.log("    ✓ Step 3 live Gaian v2 clean + tamper block recorded");
  return {
    id: "scene-05",
    videoPath: path.relative(ROOT_DIR, outPath),
    rawDurationSec: rawDur,
    trimStartSec,
    trimEndSec: rawDur,
    zooms,
  };
}

async function recordAct06Code(browser, baseUrl, targetDurSec) {
  console.log("  ● Recording Act 06 (Live 5-Line withTingi402 + CLI Cashout Punch-In)...");
  const s = await startRecordedSession(browser, `${baseUrl}/console?step=1`);
  const zooms = [];

  await s.page.waitForSelector("aside pre:visible", { timeout: 15000 });
  await smoothScrollTo(s.page, 145, 350);
  await sleep(400);
  await setIsland(s.page, "@tingi402/middleware · 5 Lines of TypeScript", {
    tone: "amber",
    tag: "NEXT.JS",
  });
  const trimStartSec = Number((s.elapsed() + 0.05).toFixed(3));

  const asideCode = s.page.locator("aside:visible").first();
  const asidePos = await getElementCenterNorm(asideCode);
  const tStartZoom = Number((s.elapsed() - trimStartSec).toFixed(3));
  zooms.push({
    label: "code-nextjs-and-cli",
    startSec: Number((tStartZoom + 0.2).toFixed(3)),
    peakSec: Number((tStartZoom + 0.95).toFixed(3)),
    holdEndSec: Number(Math.max(tStartZoom + 7.5, targetDurSec - 1.1).toFixed(3)),
    endSec: Number(Math.max(tStartZoom + 8.3, targetDurSec - 0.35).toFixed(3)),
    zoom: 1.36,
    focusX: Number(Math.min(0.84, asidePos.nx).toFixed(4)),
    focusY: Number(Math.max(0.38, Math.min(0.56, asidePos.ny)).toFixed(4)),
  });

  await sleep(4600);

  // Instant client-side switch to Step 3 + visible CLI tab (zero reload flash!) for cashout CLI snippet
  const step3Pill = s.page.locator('button:has-text("Step 3: Cash Out to PHP")').first();
  await step3Pill.click();
  await sleep(350);
  await smoothScrollTo(s.page, 145, 300);
  await sleep(250);

  const cliTab = s.page.locator('aside button:has-text("CLI"):visible').first();
  const cliPos = await getElementCenterNorm(cliTab);
  await moveCursorTo(s.page, cliPos.x, cliPos.y);
  await sleep(350);
  await pulseClickAt(s.page, cliPos.x, cliPos.y);
  await cliTab.click();
  await setIsland(s.page, "npx tingi402 cashout · 6-Point XDR Guard", {
    tone: "cyan",
    tag: "CLI",
  });
  await sleep(400);
  await hideCursor(s.page);

  const elapsedNow = s.elapsed() - trimStartSec;
  const waitMore = Math.max(3800, Math.round((targetDurSec - elapsedNow + 0.5) * 1000));
  await sleep(waitMore);

  const outPath = path.join(CLIPS_DIR, "act-06-live.webm");
  const rawDur = await s.finish(outPath);
  return {
    id: "scene-06",
    videoPath: path.relative(ROOT_DIR, outPath),
    rawDurationSec: rawDur,
    trimStartSec,
    trimEndSec: rawDur,
    zooms,
  };
}

async function main() {
  fs.mkdirSync(CLIPS_DIR, { recursive: true });
  const scenes = JSON.parse(fs.readFileSync(SCENES_PATH, "utf8"));
  const audioManifest = JSON.parse(fs.readFileSync(AUDIO_MANIFEST_PATH, "utf8"));
  const audioById = Object.fromEntries(audioManifest.acts.map((a) => [a.id, a]));

  const executablePath = resolveChromeExecutable();
  console.log(`Launching headless Chrome (${executablePath || "bundled Chromium"})...`);
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--font-render-hinting=none"],
  });

  const manifestEntries = [];
  try {
    // Act 01: 60fps Beat-Synced Kinetic Cold Open
    const a1 = audioById["scene-01"];
    const act01Out = path.join(CLIPS_DIR, "act-01-kinetic.mp4");
    const b2 = findWordTimeMs(a1, "But Stripe", 2200);
    const b3 = findWordTimeMs(a1, "nobody wants", 5200);
    const b4 = findWordTimeMs(a1, "Meet Tingee", 9600);
    let d1;
    if (!process.env.FORCE_KINETIC && fs.existsSync(act01Out)) {
      d1 = probeDurationSec(act01Out);
      console.log(`  ✓ Reusing Act 01 60fps Kinetic Cold Open (${d1.toFixed(2)}s)`);
    } else {
      console.log(
        `  ● Rendering Act 01 60fps Kinetic Cold Open (${a1.durationSec.toFixed(2)}s · beats ${b2}/${b3}/${b4}ms)...`
      );
      d1 = await renderKineticClip(browser, {
        outFile: act01Out,
        queryParams: { act: "01", b2: String(b2), b3: String(b3), b4: String(b4) },
        durationSec: a1.durationSec,
        fps: scenes.fps,
      });
    }
    manifestEntries.push({
      id: "scene-01",
      kind: "kinetic",
      videoPath: path.relative(ROOT_DIR, act01Out),
      durationSec: d1,
      zooms: [],
    });

    // Act 02: Live Landing Page /
    const a2 = audioById["scene-02"];
    manifestEntries.push({
      kind: "live",
      ...(await recordAct02Landing(browser, scenes.targetUrl, a2.durationSec)),
    });

    // Act 03: Live /console Step 1 (x402 $0.01)
    const a3 = audioById["scene-03"];
    manifestEntries.push({
      kind: "live",
      ...(await recordAct03Step1(browser, scenes.targetUrl, a3.durationSec)),
    });

    // Act 04 Intro Slam (2.2s 60fps) + Live /console Step 2 (Trustless Work 500 Refund)
    const act04IntroOut = path.join(CLIPS_DIR, "act-04-intro.mp4");
    let d4Intro;
    if (!process.env.FORCE_KINETIC && fs.existsSync(act04IntroOut)) {
      d4Intro = probeDurationSec(act04IntroOut);
      console.log(`  ✓ Reusing Act 04 Kinetic Slam (${d4Intro.toFixed(2)}s)`);
    } else {
      console.log("  ● Rendering Act 04 Kinetic Slam (2.2s @ 60fps)...");
      d4Intro = await renderKineticClip(browser, {
        outFile: act04IntroOut,
        queryParams: { act: "04-intro" },
        durationSec: 2.2,
        fps: scenes.fps,
      });
    }
    const act04Live = await recordAct04Step2(browser, scenes.targetUrl);
    manifestEntries.push({
      kind: "hybrid",
      introVideoPath: path.relative(ROOT_DIR, act04IntroOut),
      introDurationSec: d4Intro,
      ...act04Live,
    });

    // Act 05 Intro Slam (2.2s 60fps) + Live /console Step 3 (Gaian v2 QRPh + Anti-Tamper)
    const a5 = audioById["scene-05"];
    const act05IntroOut = path.join(CLIPS_DIR, "act-05-intro.mp4");
    let d5Intro;
    if (!process.env.FORCE_KINETIC && fs.existsSync(act05IntroOut)) {
      d5Intro = probeDurationSec(act05IntroOut);
      console.log(`  ✓ Reusing Act 05 Kinetic Slam (${d5Intro.toFixed(2)}s)`);
    } else {
      console.log("  ● Rendering Act 05 Kinetic Slam (2.2s @ 60fps)...");
      d5Intro = await renderKineticClip(browser, {
        outFile: act05IntroOut,
        queryParams: { act: "05-intro" },
        durationSec: 2.2,
        fps: scenes.fps,
      });
    }
    const act05Live = await recordAct05Step3(browser, scenes.targetUrl, a5.durationSec);
    manifestEntries.push({
      kind: "hybrid",
      introVideoPath: path.relative(ROOT_DIR, act05IntroOut),
      introDurationSec: d5Intro,
      ...act05Live,
    });

    // Act 06: 5-Line Code + CLI Cashout Punch-In
    const a6 = audioById["scene-06"];
    manifestEntries.push({
      kind: "live",
      ...(await recordAct06Code(browser, scenes.targetUrl, a6.durationSec)),
    });

    // Act 07: 60fps Apple Pro Max Bento Spec Grid Finale
    const a7 = audioById["scene-07"];
    const act07Dur = Math.max(12.8, a7.durationSec);
    const act07Out = path.join(CLIPS_DIR, "act-07-bento.mp4");
    console.log(`  ● Rendering Act 07 60fps Bento Spec Grid (${act07Dur.toFixed(2)}s)...`);
    const d7 = await renderKineticClip(browser, {
      outFile: act07Out,
      queryParams: { act: "07" },
      durationSec: act07Dur,
      fps: scenes.fps,
    });
    manifestEntries.push({
      id: "scene-07",
      kind: "kinetic",
      videoPath: path.relative(ROOT_DIR, act07Out),
      durationSec: d7,
      zooms: [],
    });
  } finally {
    await browser.close();
  }

  const recordManifest = {
    recordedAt: new Date().toISOString(),
    targetUrl: scenes.targetUrl,
    fps: scenes.fps,
    width: scenes.width,
    height: scenes.height,
    entries: manifestEntries,
  };
  fs.writeFileSync(RECORD_MANIFEST_PATH, `${JSON.stringify(recordManifest, null, 2)}\n`, "utf8");
  console.log(`\nRecording manifest written -> ${path.relative(ROOT_DIR, RECORD_MANIFEST_PATH)}`);
}

main().catch((err) => {
  console.error("Walkthrough recording failed:", err);
  process.exit(1);
});
