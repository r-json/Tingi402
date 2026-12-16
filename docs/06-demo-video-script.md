# 06 — Tingi402 Apple Keynote Launch Film Script & Pipeline (~2m 15s)

> **Style Direction:** Apple Keynote Launch Film (inspired by iPhone 18 Pro Max finish reveals)  
> **Published Demo Video (YouTube):** [https://youtu.be/WSNA2tZLyKk](https://youtu.be/WSNA2tZLyKk)  
> **Target Runtime:** `~2:15` (130–138 seconds · `1280×720` @ **60fps**, H.264 CRF 17, EBU R128 `-16 LUFS` AAC 192k)  
> **Live App Verified Against:** `https://tingi402.vercel.app` (`/` Landing Page & `/console` Guided 3-Step Simulator)  
> **Automated Pipeline:** `scripts/demo-video/` → `artifacts/demo-video/tingi402-apple-launch.mp4`  
> **Repository & CLI:** `https://github.com/r-json/Tingi402` · `@tingi402/cli` (`npx tingi402` / `pnpm tingi402`)

---

## 1. Visual Language & Production Quick-Sheet

### Apple Launch Film Design System

| Layer                  | Implementation Specification                                                                                                                                                                                    |
| :--------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **OLED Interstitials** | Pure `#000000` canvas with restrained iPhone 18 Pro Max finish rim-light sweeps: **Deep Burgundy (`#7F1D3A`)**, **Glacier Cyan (`#7DD3FC`)**, **Brushed Silver (`#E2E8F0`)**, and **Signal Orange (`#FA5D19`)** |
| **Live UI Framing**    | `https://tingi402.vercel.app` captured at `2x` Retina (`1920×1080` oversampled) inside a subtle OLED black bezel with a top-center **Dynamic Island Live Activity pill**                                        |
| **Motion Curves**      | Apple exponential ease-out (`cubic-bezier(0.16, 1, 0.3, 1)`) for kinetic typography, bento tiles, smooth cursor glides, and FFmpeg macro punch-in zooms (`1.0x -> 1.38x`)                                       |
| **Narration & Audio**  | `OPENAI_API_KEY` (`gpt-4o-mini-tts` / `tts-1-hd`, voice `onyx`) or zero-key `edge-tts` (`en-US-AndrewMultilingualNeural`, rate `+5%`), normalized via `loudnorm=I=-16:TP=-1.5:LRA=11`                           |
| **Subtitles**          | Centered bottom Apple Keynote `.ass` subtitles synced directly to word-boundary timestamps (`HarmonyOS Sans`, semi-transparent dark glass pill)                                                                 |

### Pronunciation Guide

| Term         | Say It Like              | Notes                                  |
| :----------- | :----------------------- | :------------------------------------- |
| **Tingi**    | _"teen-gee"_             | Philippine micro-unit retail principle |
| **Tingi402** | _"teen-gee four-oh-two"_ | Two smooth beats; crisp numbers        |
| **x402**     | _"X-four-oh-two"_        | Slight separation after "X"            |
| **QRPh**     | _"Q-R-P-H"_              | Four crisp letters                     |
| **Soroban**  | _"So-ro-ban"_            | Even stress across all three syllables |
| **Gaian**    | _"Guy-an"_               | Natural two-syllable delivery          |
| **USDC**     | _"U-S-D-C"_              | Clear acronym, never slurred           |

### Running the Automated Pipeline (`scripts/demo-video/`)

```bash
cd scripts/demo-video
npm install --no-package-lock

# 1. Generate scene-01.mp3 .. scene-07.mp3 + word-boundary audio-manifest.json
npm run audio

# 2. Render 60fps kinetic stages + record live Playwright walkthroughs against https://tingi402.vercel.app
npm run record

# 3. Apply 60fps macro punch-in zooms, cross-dissolves, loudnorm, and Apple subtitles -> final MP4
npm run render

# Or execute the full pipeline end-to-end:
npm run all
```

**Output:** `artifacts/demo-video/tingi402-apple-launch.mp4` (`artifacts/` is ignored in `.gitignore`).

---

## 2. 7-Act Kinetic Launch Film Storyboard (`~2m 15s`)

| Act & Time                | Visual Source                                                       | Choreography, Dynamic Island & Macro Zooms                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Narration                                                                                                                                                                                                                                                            |
| :------------------------ | :------------------------------------------------------------------ | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Act 01**<br>`0:00–0:16` | **60fps HTML Kinetic Stage**<br>(`kinetic-stage.html?act=01`)       | Pure `#000000` OLED canvas with specular silver, Deep Burgundy (`#7F1D3A`), Glacier Cyan (`#7DD3FC`), and Signal Orange (`#FA5D19`) sweeps across `88px` (`-0.045em`) display typography synced to exact word boundaries:<br>• Beat 1: **"You built a great API."**<br>• Beat 2: **"Stripe says no."** _(animated burgundy-orange strikethrough slash)_<br>• Beat 3: **"Subscriptions kill conversions."**<br>• Beat 4 (Hero Slam): **"Meet Tingi402."** — _"Stripe for APIs. Built for everywhere Stripe isn't."_                                                                                                       | You built a great API. [PAUSE 0.3s] But Stripe doesn't support your country—and nobody wants a twenty-dollar subscription just to try it once. [PAUSE 0.4s] Meet Tingi402. [PAUSE 0.3s] Pay-per-call billing and crash protection for APIs, powered by Stellar.      |
| **Act 02**<br>`0:16–0:34` | **Live Playwright Capture**<br>(`https://tingi402.vercel.app/`)     | Whip-cut from black into `/` hero (`Get paid $0.01 every time someone calls your API`). Dynamic Island: `tingi402.vercel.app · Stripe for APIs`. Smooth `1.32x` macro punch-in onto **`pnpm add @tingi402/middleware`**, then inertial scroll across Before vs. After (`Without Tingi402` vs. `With Tingi402`) into the pure-black **`Developer Experience`** showcase.                                                                                                                                                                                                                                                  | Inspired by Philippine tingi—paying only for the exact drop you use—Tingi402 lets any developer charge one cent per request, auto-refund crashed jobs, and cash out to local QR rails. In five lines of TypeScript.                                                  |
| **Act 03**<br>`0:34–1:04` | **Live Playwright Capture**<br>(`/console?step=1` + Macro Zoom)     | Cut to `/console?step=1` (`Step 1: Earn $0.01 / Call`, `Jollibee BGC` Receipt Scanner). Dynamic Island: `Locked · $0.01 Required`. Smooth cursor glides to **`Pay $0.01 & Unlock Receipt`**; camera punches in `1.35x` on click while Dynamic Island tracks `Settling $0.01 USDC · Stellar x402...`. Waits live for real Stellar Testnet `x402` `200 OK` settlement; Dynamic Island morphs emerald (`Settled in ~5s · 0 XLM Gas ✓`), receipt unlocks (`JOLLIBEE FOODS CORPORATION`), and camera pans to **`Your API Earnings`** (`+$0.01`) + **`Verify on Stellar Expert`**.                                             | Watch it live. A customer calls our receipt scanner API and hits a one-cent paywall. [CLICK] One click settles USDC on Stellar Testnet in five seconds—with zero gas fees for the buyer. The receipt unlocks, and our developer balance ticks up instantly.          |
| **Act 04**<br>`1:04–1:34` | **Kinetic Slam (2.2s) + Live Playwright**<br>(`/console?step=2`)    | **2.2s OLED Kinetic Slam:** **"Big job. Server crashes. Zero drama."** Cut to `/console?step=2` (`Step 2: Protect $1.00 Job`). Cursor highlights **`My API Works (200 OK)`**, selects **`My Server Crashes (500 Error)`**, and clicks **`Run Scenario B (Auto-Refund $1.00)`**. Dynamic Island tracks `Escrow Locked $1.00 · Trustless Work` → `500 Crash Detected · Resolving Dispute` → emerald `Auto-Refunded $1.00 ✓`. Macro punch-in `1.32x` locks onto **`Money Journey`** (`Auto-Refunded ($1.00)`) and live verified Stellar Expert steps.                                                                       | What about bigger one-dollar jobs? Strangers hesitate to prepay indie servers. [PAUSE 0.3s] With Trustless Work escrow built in, funds stay locked until your API succeeds. If your server crashes with a five-hundred error, Tingi402 triggers an automatic refund. |
| **Act 05**<br>`1:34–2:00` | **Kinetic Slam (2.2s) + Live Playwright**<br>(`/console?step=3`)    | **2.2s OLED Kinetic Slam:** **"Your earnings. In Pesos. Protected."** Cut to `/console?step=3` (`Step 3: Cash Out to PHP`). Dynamic Island: `Gaian v2 · $5.00 USDC → PHP (QRPh)`. Clicks **`Load Sample PH Merchant QR`** (`TINGI402 DEV SHOP` · live Gaian v2 `$5.00 USDC → ₱317.57 PHP` rate). Macro punch-in `1.38x` on **`Test Clean Withdrawal (Safe)`** (`Safe to Confirm (6/6 Safety Rules Passed)` + 6 emerald shields), then clicks **`Simulate Hacker Attack (Swap Order ID)`** — crimson alert **`Withdrawal Blocked!`** + 1-char diff box + Dynamic Island crimson **`BLOCKED · Tampered Order ID Caught`**. | When you're ready to withdraw, Gaian converts your USDC straight into Philippine Pesos via QRPh. [PAUSE 0.3s] And before anything is signed, Tingi402 checks six security rules—catching and blocking a tampered payout ID before a single cent leaves your wallet.  |
| **Act 06**<br>`2:00–2:12` | **Live Code Panel Punch-In**<br>(`/#code` + `/console?step=3` CLI)  | Smooth `1.24x` punch-in onto the dark unclipped syntax-highlighted **`withTingi402`** Next.js wrapper (`app/api/scan-receipt/route.ts`), followed by a crisp `1.32x` punch-in on the **`CLI`** tab (`tingi402 cashout`) with Dynamic Island displaying `npx tingi402 cashout · CLI Ready` (zero clipped lines).                                                                                                                                                                                                                                                                                                          | No custom smart contracts. No credit card gateways. Just wrap your route in five lines of code and ship.                                                                                                                                                             |
| **Act 07**<br>`2:12–2:25` | **60fps HTML Kinetic Bento Stage**<br>(`kinetic-stage.html?act=07`) | Pure `#000000` canvas. 6 rim-lit dark glass tiles snap in sequentially (`cubic-bezier(0.16, 1, 0.3, 1)`) in a 3×2 Apple Pro Max Bento Spec Grid:<br>• **Tile 1 (Large):** `5 Audited Stellar Tools` (`x402 · Trustless Work · Reflector · Cavos · Gaian v2`)<br>• **Tile 2:** `$0.01` _Per-Call Micropayments_<br>• **Tile 3:** `0 XLM` _Buyer Gas via Sponsored Auth_<br>• **Tile 4:** `Auto-Refund` _Soroban SLA Dispute Escrow_<br>• **Tile 5:** `6/6 Guard` _Zero Blind-Signing XDR Firewall_<br>• **Tile 6 (Wide Bottom):** `Tingi402` · `tingi402.vercel.app` · `github.com/r-json/Tingi402`                       | Five audited Stellar tools. One five-line SDK. Try Tingi402 live on Testnet today.                                                                                                                                                                                   |

---

## 3. Clean Keynote Teleprompter Script

```text
You built a great API. [PAUSE 0.3s]
But Stripe doesn't support your country—and nobody wants a twenty-dollar subscription just to try it once. [PAUSE 0.4s]
Meet Tingi402. [PAUSE 0.3s]
Pay-per-call billing and crash protection for APIs, powered by Stellar.

Inspired by Philippine tingi—paying only for the exact drop you use—Tingi402 lets any developer charge one cent per request, auto-refund crashed jobs, and cash out to local QR rails.
In five lines of TypeScript.

Watch it live.
A customer calls our receipt scanner API and hits a one-cent paywall. [CLICK]
One click settles USDC on Stellar Testnet in five seconds—with zero gas fees for the buyer.
The receipt unlocks, and our developer balance ticks up instantly.

What about bigger one-dollar jobs? Strangers hesitate to prepay indie servers. [PAUSE 0.3s]
With Trustless Work escrow built in, funds stay locked until your API succeeds.
If your server crashes with a five-hundred error, Tingi402 triggers an automatic refund.

When you're ready to withdraw, Gaian converts your USDC straight into Philippine Pesos via QRPh. [PAUSE 0.3s]
And before anything is signed, Tingi402 checks six security rules—catching and blocking a tampered payout ID before a single cent leaves your wallet.

No custom smart contracts. No credit card gateways.
Just wrap your route in five lines of code and ship.

Five audited Stellar tools. One five-line SDK.
Try Tingi402 live on Testnet today.
```

---

## 4. Judge Rubric Coverage Check

| Judging Criterion                                   | Acts Covered             | Verified On-Screen & Audio Proof                                                                                                                                   |
| :-------------------------------------------------- | :----------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Problem & Emerging-Market Fit**                   | Acts 01–02 (`0:00–0:34`) | Kinetic cold open ("Stripe says no" + "Subscriptions kill conversions") + Philippine _tingi_ framing + live `/` Before vs. After comparison.                       |
| **Live Stellar Testnet Proof**                      | Acts 03–04 (`0:34–1:34`) | Real live `$0.01` USDC `x402` settlement (`Receipt Unlocked`, `+$0.01`, `Verify on Stellar Expert`) and real live `$1.00` Soroban `500` auto-refund.               |
| **Stellar `x402` + OpenZeppelin Sponsored Auth**    | Acts 03, 07              | `Pay $0.01 & Unlock Receipt` settles in ~5s with `0 XLM` buyer gas; highlighted in Dynamic Island + Bento Tile 2 & Tile 3.                                         |
| **Trustless Work (Soroban SLA Dispute Escrow)**     | Acts 04, 07              | `Step 2: Protect $1.00 Job` runs `My Server Crashes (500 Error)` live on Soroban, showing `Auto-Refunded ($1.00)` + Bento Tile 4.                                  |
| **Reflector SEP-40 Oracle & Cavos Embedded Wallet** | Acts 03, 07              | Live FX strip (`PHP / BRL / MXN / EUR / XLM`) and `Connect Cavos` in `/console` top bar + `5 Audited Stellar Tools` Bento Tile 1.                                  |
| **Gaian v2 + 6-Point Anti-Blind-Signing Guard**     | Acts 05, 07              | Live Philippine QRPh parsing & `USDC -> PHP` conversion, `6/6 Safety Rules Passed`, and crimson `Withdrawal Blocked!` on 1-char Order ID tamper.                   |
| **Developer Experience, CLI & Deliverables**        | Acts 02, 06, 07          | `pnpm add @tingi402/middleware`, unclipped 5-line `withTingi402` Next.js wrapper, `tingi402 cashout` CLI, `tingi402.vercel.app`, and `github.com/r-json/Tingi402`. |
