# 06 — Tingi402 2.5-Minute Hackathon Demo Video Script

> **Target Length:** 2 minutes 35 seconds (155 seconds)  
> **Audience:** Stellar Chile, Rise In, SDF, Trustless Work, Cavos, and Gaian Judges  
> **Pre-Recording Checklist:**
>
> 1. Open the live Vercel Playground URL (or `http://localhost:3000`) in a clean browser window at 1440×900 (110% zoom, zero console errors).
> 2. Open a second terminal tab positioned cleanly beside or switchable for `pnpm tingi402 status` and `pnpm tingi402 cashout --tamper`.
> 3. Confirm Testnet buyer wallet holds >= `$3.00` USDC so live `x402` and both SLA Escrow demos settle smoothly.

---

## Shot-by-Shot Script

### 0:00 – 0:20 | The Hook & Problem (20s)

- **Visual:** Playground hero header + right-hand **5-Line Code Snippet Panel** showing `withTingi402({ mode: "x402", priceUsd: "0.01", ... })`.
- **Narration:**  
  "Developers in the Philippines, Latin America, and Türkiye can build great APIs and AI tools—but Stripe isn't available to most of us, and you can't bill one cent on credit cards. Meet **Tingi402**: a 5-line TypeScript middleware, CLI, and Stellar Testnet playground that gives emerging-market developers instant micropayments, programmable SLA escrow, and safe local QR cash-out—built 100% on audited Stellar infrastructure with zero custom Rust."

### 0:20 – 0:55 | Tab 1 — Live Instant `x402` + Reflector SEP-40 (35s)

- **Visual:** Stay on **Tab 1 — Instant x402 ($0.01)**.
  - Point to the live **Reflector SEP-40** `XLM/USD` card (`$0.01 ≈ ~0.08 XLM` + BRL/MXN/EUR chips).
  - Click **"1. Probe Unpaid (Get HTTP 402)"** → highlight raw `HTTP 402 Payment Required` and decoded `PAYMENT-REQUIRED` JSON (`amount: 100000`, Testnet USDC SAC, `areFeesSponsored: true`).
  - Click **"2. Pay $0.01 & Run"** → wait ~5–10s for real Stellar Testnet settlement.
  - Highlight returned Philippine BIR POS receipt JSON, buyer USDC dropping by `-0.01` while **XLM stays 0.0000000 gas**, and click the **Stellar Expert Testnet Tx link** for 2 seconds to prove it's real on-chain.
- **Narration:**  
  "First, instant pay-per-call. Our middleware quotes live XLM/USD straight from Reflector's SEP-40 Soroban oracle. An unpaid call returns HTTP 402 with the Stellar x402 payment header. One click signs only a Soroban auth entry—OpenZeppelin's facilitator sponsors the gas so the buyer pays zero XLM, settles one cent of USDC on Stellar Testnet, and returns the parsed Philippine receipt with a live Stellar Expert proof."

### 0:55 – 1:40 | Tab 2 — Trustless Work Programmable API SLA Escrow (45s)

- **Visual:** Switch to **Tab 2 — SLA Escrow ($1.00)**.
  - Point out the right-hand snippet dynamically flipping to `mode: "sla-escrow"` + `slaTimeoutMs: 15_000`.
  - Select **Path A — Healthy API (200 OK)** and click Run (or show the 5 confirmed Tx timeline rows: Deploy → Fund → `SHA-256` Milestone Proof → Approve → Release) + open the **Trustless Work Escrow Viewer** link briefly.
  - Toggle the prominent judge switch to **Path B — Simulate 500 Crash (SLA Breach)** and show the automatic SLA breach badge → `startDispute` → Arbiter `resolveDispute` returning `$1.00` USDC to the caller with live Stellar Expert links.
- **Narration:**  
  "For heavier one-dollar async jobs like batch OCR or AI generation, what if the server crashes? Tingi402 switches to `mode: "sla-escrow"` powered by Trustless Work on Soroban. When the endpoint returns 200 OK within SLA, we hash the canonical JSON with SHA-256, stamp the proof into the milestone, approve, and release USDC to the developer. Flip the switch to simulate a 500 crash—Tingi402 automatically flags the SLA breach, opens a dispute, and refunds the caller's dollar on-chain."

### 1:40 – 2:15 | Tab 3 — Gaian v2 PH QRPh Cash-Out & Anti-Blind-Signing Guard (35s)

- **Visual:** Switch to **Tab 3 — QR Cash-Out (PH QRPh)** + **WalletBar** showing Cavos 0-XLM embedded wallet / Freighter / Sandbox switcher.
  - Point to live Gaian v2 `USDC -> PHP` FX banner (`1 USDC = ₱63.51 PHP`).
  - Click **"1. Parse PH QR & Run 6-Point XDR Audit"** → highlight live Gaian v2 `parseQr` result (`QRPH · INSTAPAY_QR_P2P · gcash`), honest `gaian_kyc_required` transparency banner (Verified Offline Replay Mode), and **6/6 green security checks**.
  - Click **"2. Tamper Test (Mutate Memo 1 Char)"** → highlight the banner turning red (`BLOCKED: memoTextMatch`) proving Tingi402 refuses to sign.
- **Narration:**  
  "Finally, developers need to spend what they earn locally. Tab 3 connects live to Gaian v2 on Stellar chain 148 to parse Philippine QRPh and GCash codes and fetch live USDC-to-peso rates. Where production KYC gates live orders, we report `gaian_kyc_required` honestly and run Verified Offline Replay Mode. Most importantly, we never blind-sign: our 6-point Stellar XDR verifier checks payer, deposit address, asset issuer, exact stroop amount, memo, and expiry. Watch the Tamper Test mutate the memo by a single character—Tingi402 immediately blocks signing."

### 2:15 – 2:35 | CLI, Engineering Rigor & Closing (20s)

- **Visual:** Switch to terminal showing `pnpm tingi402 status` + `pnpm tingi402 cashout --tamper` (`exit 1`) + `pnpm test` (`38/38 passed`, `0 ESLint errors`).
- **Narration:**  
  "Everything also ships in `@tingi402/cli` (`init`, `status`, `call`, `cashout`), backed by Cavos zero-XLM embedded wallets, 38 automated Vitest tests including 19 adversarial XDR tamper vectors, and strict CI guardrails. Five lines of TypeScript, zero Stripe, 100% Stellar. Try the live playground—thanks for watching!"
