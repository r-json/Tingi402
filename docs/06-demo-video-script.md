# 06 — Tingi402 2.5-Minute Hackathon Demo Video Script

> **Target Length:** 2 minutes 35 seconds (155 seconds)  
> **Audience:** Stellar Chile, Rise In, SDF, Trustless Work, Cavos, and Gaian Judges  
> **Pre-Recording Checklist:**
>
> 1. Open `https://tingi402.vercel.app` (or `http://localhost:3000`) in a clean browser window at `1280×720` or `1920×1080` (zero console errors).
> 2. Open a second terminal tab positioned cleanly beside or switchable for `pnpm tingi402 status` and `pnpm tingi402 cashout --tamper`.
> 3. Confirm Testnet buyer wallet holds >= `$3.00` USDC so live `x402` and both SLA Escrow demos settle smoothly.

---

## Shot-by-Shot Script

### 0:00 – 0:20 | The Hook & Problem (20s)

- **Visual:** Clean Enterprise Console shell (`TopUtilityBar` with Live Ledger Strip, `LeftNavRail` with `LIVE WORKFLOWS` + Network Health Card, and right-hand **5-Line SDK** inspector showing `withTingi402({ mode: "x402", priceUsd: "0.01", ... })`).
- **Narration:**  
  "Developers in the Philippines, Latin America, and Türkiye can build great APIs and AI tools—but Stripe isn't available to most of us, and you can't bill one cent on credit cards. Meet **Tingi402**: a 5-line TypeScript middleware, CLI, and Stellar Testnet developer console that gives emerging-market developers instant micropayments, programmable SLA escrow, and safe local QR cash-out—built 100% on audited Stellar infrastructure with zero custom Rust."

### 0:20 – 0:55 | Workflow 1 — Pay-Per-Call (`x402`) + Reflector SEP-40 (35s)

- **Visual:** Stay on **Pay-Per-Call (x402)**.
  - Point to the compact **Contextual Pricing Strip** (`Endpoint Fee: $0.01 USDC · ≈ 0.081 XLM · PHP / BRL / MXN / EUR`).
  - Click **"Run Live $0.01 Payment"** → watch the 4-step pipeline light up in real time (`Unpaid Request Sent` → `Payment Required (HTTP 402)` → `Gasless Authorization Signed (0 XLM)` → `Settled & Unlocked (HTTP 200)`).
  - Highlight the **Structured Receipt Summary Table**, the top Live Ledger Strip flashing Buyer `-$0.01` / Seller `+$0.01` with `0.0000000 XLM` gas, click **Raw Proof** briefly to show decoded `PAYMENT-REQUIRED` / `PAYMENT-RESPONSE`, and open **Verify Settlement on Stellar Expert** for 2 seconds.
- **Narration:**  
  "First, instant pay-per-call, inspired by Philippine _tingi_ micro-retail. Our console quotes live XLM/USD straight from Reflector's SEP-40 Soroban oracle. One click runs the unpaid call to trigger HTTP 402, signs a Soroban auth entry with zero buyer gas via OpenZeppelin's facilitator, settles one cent of USDC on Stellar Testnet, and returns the structured Philippine receipt with a live Stellar Expert proof."

### 0:55 – 1:40 | Workflow 2 — SLA Escrow (Trustless Work) (45s)

- **Visual:** Switch to **SLA Escrow** in the left navigation rail.
  - Point out the right-hand **5-Line SDK** dynamically flipping to `mode: "sla-escrow"` + `slaTimeoutMs: 15_000`.
  - Keep **Healthy Endpoint (200 OK -> Release)** selected, click **"Run Healthy Release ($1.00)"** → show the emerald **Escrow Money Movement** path (`Buyer Account -> Trustless Work Escrow -> API Provider`), SHA-256 output proof, and the 5 confirmed rows in **Lifecycle Audit Trail** with inline `Verify Tx` links + Trustless Work Viewer link.
  - Switch to **Crashed Endpoint (500 Error -> Refund)** and click **"Simulate 500 Crash & Refund"** → show the rose dispute path, `+$1.00 Refunded` delta badge in the top ledger strip, and live `Verify Tx` links.
- **Narration:**  
  "For heavier one-dollar async jobs like batch OCR or AI generation, what if the server crashes? Tingi402 switches to `mode: "sla-escrow"` powered by Trustless Work on Soroban. When the endpoint returns 200 OK within SLA, we hash the canonical JSON with SHA-256, stamp the proof on-chain, approve, and release USDC to the developer. Flip to the crashed scenario—Tingi402 detects the HTTP 500 breach, opens a dispute, and refunds the caller's dollar automatically."

### 1:40 – 2:15 | Workflow 3 — QRPh Cash-Out & Signing Firewall (Gaian v2) (35s)

- **Visual:** Switch to **QRPh Cash-Out** (and briefly toggle **Wallet Details** slide-over showing Cavos 0-XLM embedded wallet / Freighter / Sandbox).
  - Point to Step 1 **Payout Preview** (`$5.00 USDC -> ₱317.57 PHP`, live Gaian v2 rate & Route ID).
  - Click **"Verify Clean Payout"** → highlight live Gaian v2 parsed merchant (`QRPH · INSTAPAY_QR_P2P · gcash`), calm sky-blue sandbox replay callout, and emerald **"6/6 Checks Passed — Approved for Signing"** banner.
  - Click **"Simulate Memo Tamper"** → highlight the unmistakable rose **"Signing Halted — Policy Violation"** banner and the highlighted `Order Memo` row showing `Expected` vs. `Tampered`.
- **Narration:**  
  "Finally, developers need to spend what they earn locally. Workflow 3 connects live to Gaian v2 on Stellar chain 148 to parse Philippine QRPh and GCash codes and fetch live USDC-to-peso rates. Where production KYC gates live orders, our sandbox switches transparently to deterministic Stellar XDR replay. Most importantly, we never blind-sign: our 6-point policy verifies payer, deposit address, USDC asset, exact stroop amount, order memo, and expiry. Watch Simulate Memo Tamper mutate a single character—Tingi402 immediately halts signing."

### 2:15 – 2:35 | CLI, Engineering Rigor & Closing (20s)

- **Visual:** Switch to terminal showing `pnpm tingi402 status` + `pnpm tingi402 cashout --tamper` (`exit 1`) + `pnpm test` (`39/39 passed`, `0 ESLint errors`).
- **Narration:**  
  "Everything also ships in `@tingi402/cli` (`init`, `status`, `call`, `cashout`), backed by Cavos zero-XLM embedded wallets, 39 automated Vitest tests including 19 adversarial XDR tamper vectors, and strict CI guardrails. Five lines of TypeScript, zero Stripe, 100% Stellar. Try the live console at `https://tingi402.vercel.app`—thanks for watching!"
