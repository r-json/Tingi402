<div align="center">

<br />

`Inspired by Philippine tingi · Pay only for what you use`

# Get paid `$0.01` every time someone calls your API

**Stripe for APIs — built for developers in countries where Stripe doesn't work.**  
Add a 5-line paywall to any API, auto-refund crashed jobs, and cash out earnings to GCash or QRPh.

<br />

[![Try Live Demo](https://img.shields.io/badge/Try_Live_Demo-tingi402.vercel.app-FA5D19?style=for-the-badge&logo=vercel&logoColor=white)](https://tingi402.vercel.app/console)
[![Watch Demo Video](https://img.shields.io/badge/Watch_Demo-YouTube_Launch_Film-FF0000?style=for-the-badge&logo=youtube&logoColor=white)](https://youtu.be/WSNA2tZLyKk)
[![Stellar Testnet](https://img.shields.io/badge/Stellar_Testnet-5_Audited_Tools-0A0A0A?style=for-the-badge&logo=stellar&logoColor=white)](#-under-the-hood--5-audited-stellar-tools)
[![Tests](https://img.shields.io/badge/Vitest-39%2F39_Passing-10B981?style=for-the-badge&logo=vitest&logoColor=white)](#-run--verify-locally-step-by-step)

<br />

```bash
pnpm add @tingi402/middleware
```

[**Watch 2-Min Demo**](https://youtu.be/WSNA2tZLyKk) · [**Live Demo (`/console`)**](https://tingi402.vercel.app/console) · [**Landing Page (`/`)**](https://tingi402.vercel.app) · [**3-Step Walkthrough**](#-how-it-works-in-3-steps) · [**5-Line Quickstart**](#-add-tingi402-in-5-lines)

<br />

[![Watch the Tingi402 Launch Demo](https://img.youtube.com/vi/WSNA2tZLyKk/maxresdefault.jpg)](https://youtu.be/WSNA2tZLyKk)

_Click above to watch the 2-minute live Stellar Testnet walkthrough on YouTube — [https://youtu.be/WSNA2tZLyKk](https://youtu.be/WSNA2tZLyKk)_

</div>

---

## Why Tingi402?

In the Philippines, **_tingi_** means buying only the exact small amount you need instead of a whole bottle. Tingi402 brings _tingi_ pricing (`$0.01` per API call) to the web over standard HTTP `402` — built 100% in TypeScript on audited Stellar infrastructure with **zero custom Rust**.

| Without Tingi402                                                             | With Tingi402                                                                  |
| :--------------------------------------------------------------------------- | :----------------------------------------------------------------------------- |
| Blocked from Stripe without a US LLC or foreign bank account                 | Wrap any Next.js or Express route in **5 lines of TypeScript**                 |
| Forced to charge `$20/mo` subscriptions nobody buys just to test an API once | Earn **`$0.01` per request globally** — no credit cards or caller gas fees     |
| Strangers don't trust indie APIs with upfront money for heavy async jobs     | Built-in **Trustless Work escrow** auto-refunds crashed `500` jobs             |
| Crypto earnings stay trapped in a wallet with blind-signing risk             | Cash out safely to **Philippine QRPh / GCash** with a **6-point safety guard** |

---

## How It Works in 3 Steps

Experience the full indie API business loop (**ReceiptAI · Manila**) live at **[tingi402.vercel.app/console](https://tingi402.vercel.app/console)**:

### Step 1 · Earn `$0.01` Per API Call — [`/console?step=1`](https://tingi402.vercel.app/console?step=1)

> _Powered by **Stellar `x402`** + **OpenZeppelin Sponsored Facilitator** + **Reflector SEP-40 Oracle**_

1. A caller sends a `Jollibee BGC` receipt to `POST /api/demo/receipt-ocr` and hits a standard **HTTP `402` paywall** (`$0.01 ≈ ₱0.63`).
2. Clicking **`Pay $0.01 & Unlock Receipt`** settles USDC on Stellar Testnet in ~5 seconds with **`0 XLM` buyer gas**.
3. The itemized receipt unlocks, **`Your API Earnings`** ticks up **`+$0.01`**, and live `PHP / BRL / MXN / EUR / XLM` rates stream from **Reflector SEP-40**.

<p align="center">
  <img src="docs/assets/step-1-x402.gif" alt="Step 1: Live $0.01 Stellar x402 pay-per-call settlement unlocking a Jollibee receipt with 0 XLM gas" width="100%" />
</p>

### Step 2 · Auto-Refund If Your API Crashes — [`/console?step=2`](https://tingi402.vercel.app/console?step=2)

> _Powered by **Trustless Work Single-Release Escrow** on Soroban_

1. A client locks **`$1.00 USDC`** in a neutral Soroban vault for a heavy batch job (`PH-BIR-Q4-Receipts-Batch`).
2. **`My API Works (200 OK)`:** Tingi402 stamps a canonical `SHA-256` output proof on-chain and releases **`+$1.00`** to your earnings.
3. **`My Server Crashes (500 Error)`:** Tingi402 detects the SLA breach, opens a dispute, and **auto-refunds `$1.00`** back to the caller.

<p align="center">
  <img src="docs/assets/step-2-escrow.gif" alt="Step 2: Live $1.00 Trustless Work Soroban escrow auto-refunding a simulated 500 server crash" width="100%" />
</p>

### Step 3 · Cash Out Earnings to GCash / QRPh — [`/console?step=3`](https://tingi402.vercel.app/console?step=3)

> _Powered by **Gaian v2 (`chainId: 148`)** + **6-Point Anti-Blind-Signing XDR Guard**_

1. Convert `$5.00 USDC` to Philippine Pesos using live Gaian v2 FX and a Philippine QRPh / GCash merchant code (`TINGI402 DEV SHOP`).
2. **`Test Clean Withdrawal (Safe)`** verifies **6 pre-sign safety rules** (`Your Wallet`, `Official Payout Vault`, `Currency is USDC`, `Exact Amount`, `Exact Order ID`, `Quote Still Valid`).
3. **`Simulate Hacker Attack (Swap Order ID)`** mutates a single character and triggers an immediate **`Withdrawal Blocked!`** halt before signing.

<p align="center">
  <img src="docs/assets/step-3-cashout.gif" alt="Step 3: Live Gaian v2 QRPh cash-out passing 6/6 safety checks and blocking a 1-character tampered Order ID" width="100%" />
</p>

---

## Add Tingi402 in 5 Lines

### Step 1 — Install

```bash
pnpm add @tingi402/middleware
```

### Step 2 — Wrap Your Next.js 15 or Express Route

```ts
// app/api/receipt-ocr/route.ts (@tingi402/middleware/next)
import { withTingi402 } from "@tingi402/middleware/next";

export const POST = withTingi402(
  {
    mode: "x402", // or "sla-escrow" for $1.00 crash-refund vaults
    priceUsd: "0.01",
    payTo: process.env.TINGI402_PAY_TO!,
    network: "stellar:testnet",
    slaTimeoutMs: 15_000,
  },
  async (_req, ctx) => Response.json({ ok: true, txHash: ctx.payment.txHash })
);
```

<details>
<summary>Express adapter example (<code>@tingi402/middleware/express</code>)</summary>

```ts
import express from "express";
import { withTingi402Express } from "@tingi402/middleware/express";

const app = express();
app.use(express.json());

app.post(
  "/api/receipt-ocr",
  withTingi402Express(
    {
      mode: "x402",
      priceUsd: "0.01",
      payTo: process.env.TINGI402_PAY_TO!,
      network: "stellar:testnet",
    },
    async (_req, res, ctx) => {
      res.json({ ok: true, txHash: ctx.payment.txHash, explorerUrl: ctx.payment.explorerUrl });
    }
  )
);
```

</details>

### Step 3 — Call or Cash Out via `@tingi402/cli`

```bash
pnpm tingi402 status                                          # Balances + live Reflector XLM/USD
pnpm tingi402 init --dir ./my-paid-api                        # Scaffold .env + 5-line route
pnpm tingi402 call --url https://tingi402.vercel.app/api/demo/receipt-ocr --max-usd 0.05
pnpm tingi402 cashout --amount 5.00                           # Live Gaian v2 QRPh + 6/6 XDR check
pnpm tingi402 cashout --amount 5.00 --tamper                  # Proves 1-char tamper block (exit 1)
```

---

## Run & Verify Locally (Step-by-Step)

```bash
# 1. Clone & install workspace dependencies (Node >= 20, pnpm 10)
git clone https://github.com/r-json/Tingi402.git && cd Tingi402
pnpm install

# 2. Configure Testnet credentials (see .env.example for free faucet/key links)
cp .env.example .env

# 3. Bootstrap Testnet wallets & USDC trustlines via Friendbot + SDEX
pnpm setup:testnet

# 4. Run full quality gate (39/39 Vitest tests, 0 ESLint errors, clean typecheck & build)
pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build

# 5. Execute live Stellar Testnet proofs
pnpm verify:x402              # Live $0.01 x402 payment (0 XLM buyer gas)
pnpm verify:sla               # Live $1.00 Trustless Work Healthy Release (200 OK)
pnpm verify:sla -- --crash    # Live $1.00 Trustless Work Crash Auto-Refund (500 Error)

# 6. Launch the interactive Playground at http://localhost:3000
pnpm dev
```

---

## Under the Hood · 5 Audited Stellar Tools

```mermaid
flowchart LR
    Dev["API Caller / AI Agent / Judge"]
    Wallet["Cavos Embedded Wallet (0 XLM G...) / Freighter / Sandbox"]
    Play["Tingi402 Next.js 15 Playground & @tingi402/cli"]
    MW["@tingi402/middleware (Next.js + Express)"]

    X402["Stellar x402 + OpenZeppelin Sponsored Facilitator"]
    Ref["Reflector SEP-40 Oracle (Soroban RPC)"]
    TW["Trustless Work Single-Release Escrow (Soroban)"]
    Gaian["Gaian v2 API (PH QRPh / GCash · Chain 148)"]
    Guard["6-Point Anti-Blind-Signing XDR Verifier"]

    Dev --> Wallet --> Play --> MW
    MW -->|"Step 1: Instant $0.01"| X402
    MW -->|"Live XLM/USD + FX"| Ref
    MW -->|"Step 2: $1.00 SLA + SHA-256 / Dispute"| TW
    Play -->|"Step 3: Live parseQr + FX"| Gaian
    Gaian -->|"Deposit XDR"| Guard
    Guard -->|"6/6 Pass Only"| Wallet
```

| Layer                     | Audited Tool / SDK                                           | Role in Tingi402                                                                                  |
| :------------------------ | :----------------------------------------------------------- | :------------------------------------------------------------------------------------------------ |
| **Instant Micropayments** | `@x402/stellar` + OpenZeppelin Sponsored Facilitator         | HTTP `402` challenge → Soroban `SignAuthEntry` → gasless settlement (`0 XLM` buyer gas)           |
| **Async API SLA Escrow**  | `@trustless-work/escrow` (`3.0.5`)                           | Non-custodial Single-Release Soroban escrow (`200 OK` SHA-256 release OR `500` crash auto-refund) |
| **On-Chain Oracle**       | Reflector SEP-40 (Soroban RPC)                               | Live 14-decimal `XLM/USD` + `BRL` / `MXN` / `EUR` reference FX with automatic fallback            |
| **Embedded Wallet**       | Cavos (`@cavos/kit@0.6.2`) + Freighter + Sandbox             | Google / GitHub / Email onboarding with 0-XLM sponsored `create()` & `addTrustline()`             |
| **Local QR Cash-Out**     | Gaian v2 (`@gaian-network/sdk@2.0.0`) + 6-Point XDR Verifier | Live PH QRPh / GCash `parseQr` + live `USDC → PHP` FX + 19-test anti-blind-signing firewall       |

<details>
<summary><strong>Verified Live Stellar Testnet Proofs (12+ Confirmed On-Chain Transactions)</strong></summary>

#### 1. Instant `x402` Sponsored Micropayments (`0 XLM` Buyer Gas)

| Flow                                          | Verified Effect                                                     | Stellar Expert Proof                                                                                                              |
| :-------------------------------------------- | :------------------------------------------------------------------ | :-------------------------------------------------------------------------------------------------------------------------------- |
| Testnet SDEX Bootstrap (`pnpm setup:testnet`) | Swapped Friendbot XLM → `10.0000000` Testnet USDC                   | [`2cf12198...f6972`](https://stellar.expert/explorer/testnet/tx/2cf12198e1d32dbb20274bb2efe22ac2e371e0aa39df761477dfef27223f6972) |
| CLI `x402` Payment (`pnpm verify:x402`)       | Buyer `10.00 -> 9.99 USDC` (**XLM unchanged**), Seller `+0.01 USDC` | [`482b0536...906e9`](https://stellar.expert/explorer/testnet/tx/482b053661847d4d8041886f1e767f8fbc4fe0c08be2ce560a3befc55cd906e9) |
| Playground Step 1 (`POST /api/demo/x402-pay`) | Buyer `9.99 -> 9.98 USDC` (**XLM unchanged**), settled on Testnet   | [`cf4cb2a9...d5cd5`](https://stellar.expert/explorer/testnet/tx/cf4cb2a9cfed7fbf1d601f5df421d942dfba51333e5ef00d1f9da1a4923d5cd5) |

#### 2. Trustless Work Escrow — Scenario A (`200 OK` → `$1.00` Release)

- **Contract:** [`CALVWHKB...OHAYUC`](https://viewer.trustlesswork.com/CALVWHKBNQJTZNGIVE2YQNRREKTR54BRK6DH4WW3B4DOJE3SO4OHAYUC) ·
  [Deploy](https://stellar.expert/explorer/testnet/tx/9310ff1745e0524343f53de6d987dccea1d4d53e62c3352e18cc15c6299d87f1) ·
  [Fund `$1.00`](https://stellar.expert/explorer/testnet/tx/4093b26838708b0626b2252335ddaa041d77c51ee349c066172d66b1dfc10226) ·
  [SHA-256 Proof](https://stellar.expert/explorer/testnet/tx/7e6d5109e8fe626180c059e77cac9d59a5e1123c9cda9c23c8cf4c8a2539a695) ·
  [Approve](https://stellar.expert/explorer/testnet/tx/bef2f35d5e32f9cf6eaa5a7da01c38150acd7c55808ac7316d8f72e3069aee82) ·
  [Release `$1.00`](https://stellar.expert/explorer/testnet/tx/bf0ef22efc39452df9d13a546801ae110766167d5e691464eb23751375b19b1b)

#### 3. Trustless Work Escrow — Scenario B (`500` Crash → `$1.00` Auto-Refund)

- **Contract:** [`CDYFFZKL...2PTIJ6`](https://viewer.trustlesswork.com/CDYFFZKL74VLI44VKKNPKVXBNRMJ7CT2M3GZV2I4D5SZWLRJBL2PTIJ6) ·
  [Deploy](https://stellar.expert/explorer/testnet/tx/a76b62228f4cbac5cdb396c96de73b70bf5781f296802633750113aec9ecb292) ·
  [Fund `$1.00`](https://stellar.expert/explorer/testnet/tx/443e16bf74f490152837e9d518207fbc2edd8d792a23474bf15d04369a47abc0) ·
  [Start Dispute](https://stellar.expert/explorer/testnet/tx/0b0a309a64fc5d48957bd545ced08118dfebe1f03f174d3d070ca1494ac299e7) ·
  [Resolve & Refund `$1.00`](https://stellar.expert/explorer/testnet/tx/5f1a1cac5c0619ea0680ee7120584717e7252da2296c3b62915f30962718b7d5)

#### 4. Live Gaian v2 API & 6-Point Anti-Blind-Signing Guard

- Live `GET /api/v2/exchange-rate?country=PH&settlementCurrency=USDC` (`routeId: 7`) & `POST /api/v2/parseQr` (`qrProvider: "qrph"`, `bankBin: "INSTAPAY_QR_P2P"`, `accountNumber: "gcash"`).
- Backed by **19 adversarial Vitest tests** (`packages/middleware/test/gaian-verifier.test.ts`) rejecting 1-character memo mutations, spoofed issuers, `±1` stroop edits, swapped deposit addresses, multi-op injections, expired timebounds, and FeeBump envelopes.

</details>

---

## Monorepo & Documentation

```text
Tingi402/
├── apps/playground/        # Next.js 15 App Router landing (/) + 3-step console (/console)
├── packages/middleware/    # @tingi402/middleware (x402, SLA escrow, Reflector, Gaian verifier)
├── packages/cli/           # @tingi402/cli (init, status, call, cashout)
├── scripts/demo-video/     # Automated 60fps Apple Keynote launch video pipeline
└── docs/                   # WBS, RTM, Gantt, API Spec, SQA Test Reports & Demo Script
```

<details>
<summary><strong>Deploy to Vercel / Render & Read Full Software Engineering Docs</strong></summary>

- **Vercel (Primary):** Import `r-json/Tingi402`, set Root Directory to `apps/playground`, copy env vars from [`.env.example`](.env.example), and add your domain to Cavos Callback URLs.
- **Render (Mirror):** Open `https://dashboard.render.com/blueprints` → select `r-json/Tingi402` (`render.yaml`).
- **Engineering Docs:**
  - [01 — Project Planning, WBS & Risk Analysis](docs/01-project-planning-and-risk-analysis.md)
  - [02 — Requirements Specification, Backlog & Traceability Matrix](docs/02-requirements-and-backlog.md)
  - [03 — Gantt Schedule & 4-Sprint Plan](docs/03-gantt-and-sprint-plan.md)
  - [04 — Engineering Standards, Clean Code Baselines & API/SDK Spec](docs/04-engineering-standards-and-api-spec.md)
  - [05 — SQA Plan & Living Sprint Test Execution Reports](docs/05-sqa-plan-and-test-reports.md)
  - [06 — Tingi402 Apple Keynote Launch Film Script & Pipeline](docs/06-demo-video-script.md)

</details>

---

<div align="center">

**Built for the Build Your Bridge: Hackathon** · _Open / Builder Tools_ + _Stellar Payments with Fystack & Gaian_

</div>
