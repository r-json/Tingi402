<div align="center">

<br />

`Inspired by Philippine tingi · Pay only for what you use`

# Get paid `$0.01` every time someone calls your API

**Stripe for APIs — built for developers in countries where Stripe doesn't work.**  
Add a 5-line paywall to any API, auto-refund crashed jobs, and cash out earnings to GCash or QRPh.

<br />

[![Live Playground](https://img.shields.io/badge/Try_Live_Demo-tingi402.vercel.app-FA5D19?style=for-the-badge&logo=vercel&logoColor=white)](https://tingi402.vercel.app/console)
[![Stellar Testnet](https://img.shields.io/badge/Stellar_Testnet-5_Audited_Tools-0A0A0A?style=for-the-badge&logo=stellar&logoColor=white)](#-under-the-hood-for-judges--5-audited-stellar-tools)
[![Tests](https://img.shields.io/badge/Vitest-39%2F39_Passing-10B981?style=for-the-badge&logo=vitest&logoColor=white)](#-run--verify-locally-step-by-step)

<br />

```bash
pnpm add @tingi402/middleware
```

[**Live Demo (`/console`)**](https://tingi402.vercel.app/console) · [**Landing Page (`/`)**](https://tingi402.vercel.app) · [**3-Step Walkthrough**](#-how-it-works--from-1-cent-api-call-to-philippine-pesos-in-3-steps) · [**5-Line Quickstart**](#-add-tingi402-in-5-lines) · [**Testnet Proofs**](#-verified-live-stellar-testnet-proofs)

</div>

---

## Why Tingi402? ("Tingi" = Pay Only for What You Use)

In the Philippines, **_tingi_** means buying only the exact small amount you need instead of a whole bottle. Tingi402 brings _tingi_ pricing (`$0.01` per API call) to the web over standard HTTP `402` — built 100% in TypeScript on audited Stellar infrastructure with **zero custom Rust**.

| Without Tingi402                                                             | With Tingi402                                                                  |
| :--------------------------------------------------------------------------- | :----------------------------------------------------------------------------- |
| Blocked from Stripe without a US LLC or foreign bank account                 | Wrap any Next.js or Express route in **5 lines of TypeScript**                 |
| Forced to charge `$20/mo` subscriptions nobody buys just to test an API once | Earn **`$0.01` per request globally** — no credit cards or caller gas fees     |
| Strangers don't trust indie APIs with upfront money for heavy async jobs     | Built-in **Trustless Work escrow** auto-refunds crashed `500` jobs             |
| Crypto earnings stay trapped in a wallet with blind-signing risk             | Cash out safely to **Philippine QRPh / GCash** with a **6-point safety guard** |

### Who Is This For?

- **Indie AI & Tool Builders** — Monetize receipt OCR, web scrapers, or PDF parsers per request so anyone can try your API for `$0.01` instead of bouncing at a `$20` paywall.
- **PH, LatAm & Emerging-Market Devs** — Get paid globally from Manila, Santiago, or Istanbul without a US company or Stripe merchant account, and withdraw earnings into local currency.
- **AI Agents & MCP Tools** — Let autonomous agents pay `$0.01` per tool call over standard HTTP `402` with zero human credit cards or billing dashboards.

---

## How It Works — From 1-Cent API Call to Philippine Pesos in 3 Steps

Experience the full indie API business loop (**ReceiptAI · Manila**) live at **[tingi402.vercel.app/console](https://tingi402.vercel.app/console)**:

### Step 1 · Earn `$0.01` Per API Call — [`/console?step=1`](https://tingi402.vercel.app/console?step=1)

> _Powered by **Stellar `x402`** + **OpenZeppelin Sponsored Facilitator** + **Reflector SEP-40 Oracle**_

1. A caller hits your receipt scanner endpoint (`POST /api/demo/receipt-ocr`) with a `Jollibee BGC` receipt and receives a standard **HTTP `402` paywall** (`$0.01 ≈ ₱0.63`).
2. The caller clicks **`Pay $0.01 & Unlock Receipt`** — signing a Soroban auth entry with **`0 XLM` buyer gas** via OpenZeppelin's sponsored Testnet facilitator.
3. Payment settles on Stellar Testnet in ~5 seconds, the itemized Philippine receipt unlocks (`Chickenjoy 2pc`, `Jolly Spaghetti`, `₱245.00`), **`Your API Earnings`** ticks up **`+$0.01`**, and live `PHP / BRL / MXN / EUR / XLM` values stream from **Reflector SEP-40**.

### Step 2 · Auto-Refund If Your API Crashes — [`/console?step=2`](https://tingi402.vercel.app/console?step=2)

> _Powered by **Trustless Work Single-Release Escrow** on Soroban_

1. A client locks **`$1.00 USDC`** inside a neutral Soroban vault for a heavy batch job (`PH-BIR-Q4-Receipts-Batch`).
2. **Scenario A — `My API Works (200 OK)`:** Tingi402 hashes the canonical JSON output with `SHA-256`, stamps the delivery proof on-chain, approves, and releases **`+$1.00`** to your developer balance.
3. **Scenario B — `My Server Crashes (500 Error)`:** Tingi402 detects the SLA breach, opens a dispute, and **auto-refunds the full `$1.00`** back to the caller on Stellar Testnet.

### Step 3 · Cash Out Earnings to GCash / QRPh — [`/console?step=3`](https://tingi402.vercel.app/console?step=3)

> _Powered by **Gaian v2 (`chainId: 148`)** + **6-Point Anti-Blind-Signing XDR Guard**_

1. Select a payout amount (`$5.00 USDC`) and load a Philippine QRPh / GCash merchant QR (`TINGI402 DEV SHOP`) to fetch live **`USDC → PHP`** FX directly from Gaian v2.
2. Click **`Test Clean Withdrawal (Safe)`** — Tingi402 inspects **6 pre-sign safety rules** (`Your Wallet`, `Official Payout Vault`, `Currency is USDC`, `Exact Amount`, `Exact Order ID`, `Quote Still Valid`) and approves (`6/6 Safety Rules Passed`).
3. Click **`Simulate Hacker Attack (Swap Order ID)`** — mutating a single character in the Order ID triggers an immediate **`Withdrawal Blocked!`** halt before any key ever signs.

---

## Add Tingi402 in 5 Lines

### Step 1 — Install the Middleware

```bash
pnpm add @tingi402/middleware
```

### Step 2 — Wrap Any Next.js 15 or Express Route

#### Next.js 15 App Router (`@tingi402/middleware/next`)

```ts
import { withTingi402 } from "@tingi402/middleware/next";

export const POST = withTingi402(
  {
    mode: "x402", // switch to "sla-escrow" for $1.00 crash-refund vaults
    priceUsd: "0.01",
    payTo: process.env.TINGI402_PAY_TO!,
    network: "stellar:testnet",
    slaTimeoutMs: 15_000, // enforced in "sla-escrow" mode
  },
  async (_req, ctx) => {
    // ctx.payment includes verified txHash, explorerUrl, payer, mode & escrowContractId
    return Response.json({ ok: true, txHash: ctx.payment.txHash });
  }
);
```

#### Express (`@tingi402/middleware/express`)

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

### Step 3 — Pay or Cash Out from `@tingi402/cli`

```bash
# 1. Check Horizon XLM/USDC balances + live Reflector SEP-40 XLM/USD price
pnpm tingi402 status

# 2. Scaffold a sample .env and 5-line paid Next.js route in any folder
pnpm tingi402 init --dir ./my-paid-api

# 3. Auto-pay any Tingi402 x402 endpoint from terminal or AI agent (with USD spend cap)
pnpm tingi402 call \
  --url https://tingi402.vercel.app/api/demo/receipt-ocr \
  --method POST \
  --data '{"receiptText":"JOLLIBEE BGC TOTAL PHP 245.00"}' \
  --max-usd 0.05

# 4. Parse PH QRPh/GCash via live Gaian v2, fetch live PHP FX, and run 6-point XDR audit
pnpm tingi402 cashout --amount 5.00

# 5. Prove anti-blind-signing protection (mutates memo by 1 char -> exits with code 1 BLOCKED)
pnpm tingi402 cashout --amount 5.00 --tamper
```

---

## Run & Verify Locally (Step-by-Step)

```bash
# Step 1: Clone & install workspace dependencies (Node >= 20, pnpm 10)
git clone https://github.com/r-json/Tingi402.git
cd Tingi402
pnpm install

# Step 2: Configure Stellar Testnet & SDK credentials (see .env.example for free key links)
cp .env.example .env

# Step 3: Bootstrap Testnet wallets & USDC trustlines via Friendbot + SDEX
pnpm setup:testnet

# Step 4: Run full static, unit, and build quality gate (39/39 Vitest tests, 0 ESLint errors)
pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build

# Step 5: Execute live Stellar Testnet proofs from terminal
pnpm verify:x402              # Live $0.01 x402 payment (0 XLM buyer gas)
pnpm verify:sla               # Live $1.00 Trustless Work Healthy Release (200 OK)
pnpm verify:sla -- --crash    # Live $1.00 Trustless Work Crash Dispute Refund (500 Error)

# Step 6: Launch the interactive 3-step Testnet Playground at http://localhost:3000
pnpm dev
```

---

## Under the Hood (For Judges) · 5 Audited Stellar Tools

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

| Layer                     | Audited Tool / SDK                                                                                          | Live Stellar Testnet Identifier / Endpoint                                                                                                            | Role in Tingi402                                                                                                                     |
| :------------------------ | :---------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------- |
| **Instant Micropayments** | `@x402/stellar`, `@x402/core`, `@x402/fetch`, `@x402/express` (`2.34.0`) + OpenZeppelin Testnet Facilitator | `https://channels.openzeppelin.com/x402/testnet` · USDC SAC `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`                                | HTTP `402` challenge → Soroban `SignAuthEntry` → gasless facilitator settlement (`0 XLM` buyer gas)                                  |
| **Async API SLA Escrow**  | `@trustless-work/escrow` (`3.0.5`) + Dev REST API                                                           | `https://dev.api.trustlesswork.com` · USDC Issuer `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`                                          | Non-custodial Single-Release Soroban escrow (`deploy -> fund -> SHA-256 proof -> approve -> release` OR `dispute -> resolve refund`) |
| **On-Chain Oracle**       | Reflector SEP-40 (read-only Soroban RPC)                                                                    | CEX/DEX (`XLM/USD`): `CCYOZJCOPG34LLQQ7N24YXBM7LL62R7ONMZ3G6WZAAYPB5OYKOMJRN63` · Fiat FX: `CCSSOHTBL3LEWUCBBEB5NJFC2OKFRC74OWEIJIZLRJBGAAU4VMU5NV4W` | Live 14-decimal `i128` `XLM/USD` + `BRL`/`MXN`/`EUR` reference rates with automatic contract fallback                                |
| **Embedded Wallet**       | Cavos (`@cavos/kit@0.6.2`) + Freighter + Sandbox                                                            | Classic Stellar `G...` Ed25519 via Cavos Vault                                                                                                        | Hardware-isolated Google / GitHub / Email onboarding with 0-XLM sponsored `create()` & `addTrustline()`                              |
| **Local QR Cash-Out**     | Gaian v2 (`@gaian-network/sdk@2.0.0`) + Custom XDR Guard                                                    | `https://api.gaian.network` (`chainId: 148`, `country: "PH"`)                                                                                         | Live PH QRPh / GCash `parseQr` + live `USDC -> PHP` FX + honest `gaian_kyc_required` + 6-point anti-blind-signing XDR audit          |

---

## Verified Live Stellar Testnet Proofs

Every core payment, oracle quote, escrow release, and escrow dispute refund has been executed live on Stellar Testnet:

### 1. Instant `x402` Sponsored Micropayments (`0 XLM` Buyer Gas)

| Flow                                          | Verified Effect                                                     | Stellar Expert Proof                                                                                                              |
| :-------------------------------------------- | :------------------------------------------------------------------ | :-------------------------------------------------------------------------------------------------------------------------------- |
| Testnet SDEX Bootstrap (`pnpm setup:testnet`) | Swapped Friendbot XLM → `10.0000000` Testnet USDC                   | [`2cf12198...f6972`](https://stellar.expert/explorer/testnet/tx/2cf12198e1d32dbb20274bb2efe22ac2e371e0aa39df761477dfef27223f6972) |
| CLI `x402` Payment (`pnpm verify:x402`)       | Buyer `10.00 -> 9.99 USDC` (**XLM unchanged**), Seller `+0.01 USDC` | [`482b0536...906e9`](https://stellar.expert/explorer/testnet/tx/482b053661847d4d8041886f1e767f8fbc4fe0c08be2ce560a3befc55cd906e9) |
| Playground Step 1 (`POST /api/demo/x402-pay`) | Buyer `9.99 -> 9.98 USDC` (**XLM unchanged**), settled on Testnet   | [`cf4cb2a9...d5cd5`](https://stellar.expert/explorer/testnet/tx/cf4cb2a9cfed7fbf1d601f5df421d942dfba51333e5ef00d1f9da1a4923d5cd5) |

### 2. Trustless Work API SLA Escrow — Scenario A (Healthy `200 OK` → `$1.00` Release)

- **Escrow Contract:** `CALVWHKBNQJTZNGIVE2YQNRREKTR54BRK6DH4WW3B4DOJE3SO4OHAYUC` ([Trustless Work Viewer](https://viewer.trustlesswork.com/CALVWHKBNQJTZNGIVE2YQNRREKTR54BRK6DH4WW3B4DOJE3SO4OHAYUC))

| Step                                         | Stellar Expert Proof                                                                                                              |
| :------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------- |
| Deploy Single-Release Escrow                 | [`9310ff17...d87f1`](https://stellar.expert/explorer/testnet/tx/9310ff1745e0524343f53de6d987dccea1d4d53e62c3352e18cc15c6299d87f1) |
| Fund `$1.00` Testnet USDC                    | [`4093b268...10226`](https://stellar.expert/explorer/testnet/tx/4093b26838708b0626b2252335ddaa041d77c51ee349c066172d66b1dfc10226) |
| Stamp Canonical `SHA-256` Proof in Milestone | [`7e6d5109...9a695`](https://stellar.expert/explorer/testnet/tx/7e6d5109e8fe626180c059e77cac9d59a5e1123c9cda9c23c8cf4c8a2539a695) |
| Caller Approves Milestone                    | [`bef2f35d...aee82`](https://stellar.expert/explorer/testnet/tx/bef2f35d5e32f9cf6eaa5a7da01c38150acd7c55808ac7316d8f72e3069aee82) |
| Release `$1.00` USDC to API Provider         | [`bf0ef22e...19b1b`](https://stellar.expert/explorer/testnet/tx/bf0ef22efc39452df9d13a546801ae110766167d5e691464eb23751375b19b1b) |

### 3. Trustless Work API SLA Escrow — Scenario B (Simulated `500` Crash → `$1.00` Auto-Refund)

- **Escrow Contract:** `CDYFFZKL74VLI44VKKNPKVXBNRMJ7CT2M3GZV2I4D5SZWLRJBL2PTIJ6` ([Trustless Work Viewer](https://viewer.trustlesswork.com/CDYFFZKL74VLI44VKKNPKVXBNRMJ7CT2M3GZV2I4D5SZWLRJBL2PTIJ6))

| Step                                                 | Stellar Expert Proof                                                                                                              |
| :--------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------- |
| Deploy Single-Release Escrow                         | [`a76b6222...cb292`](https://stellar.expert/explorer/testnet/tx/a76b62228f4cbac5cdb396c96de73b70bf5781f296802633750113aec9ecb292) |
| Fund `$1.00` Testnet USDC                            | [`443e16bf...7abc0`](https://stellar.expert/explorer/testnet/tx/443e16bf74f490152837e9d518207fbc2edd8d792a23474bf15d04369a47abc0) |
| Caller Starts SLA Breach Dispute                     | [`0b0a309a...299e7`](https://stellar.expert/explorer/testnet/tx/0b0a309a64fc5d48957bd545ced08118dfebe1f03f174d3d070ca1494ac299e7) |
| Arbiter Resolves Dispute & Refunds `$1.00` to Caller | [`5f1a1cac...8b7d5`](https://stellar.expert/explorer/testnet/tx/5f1a1cac5c0619ea0680ee7120584717e7252da2296c3b62915f30962718b7d5) |

### 4. Live Gaian v2 API & 6-Point Anti-Blind-Signing XDR Verifier

- **Live `GET /api/v2/exchange-rate?country=PH&settlementCurrency=USDC`:** Live PH Peso conversion (`routeId: 7`)
- **Live `POST /api/v2/parseQr` (PH QRPh / GCash):** `qrProvider: "qrph"`, `bankBin: "INSTAPAY_QR_P2P"`, `accountNumber: "gcash"`
- **Zero Blind Signing Guarantee:** `verifyGaianStellarTx` (`packages/middleware/src/gaian-verifier.ts`) is verified by **19 automated adversarial Vitest tests** (`packages/middleware/test/gaian-verifier.test.ts`) proving deterministic rejection of 1-character memo mutations, wrong memo types, spoofed token issuers, `±1` stroop amount changes, swapped deposit addresses, operation-level source spoofing, multi-operation injection, expired/unbounded timebounds, and FeeBump envelopes.

---

## Monorepo Structure

```text
Tingi402/
├── apps/
│   └── playground/       # Next.js 15 App Router flagship landing (/) + 3-step console (/console)
├── packages/
│   ├── middleware/       # @tingi402/middleware (x402, SLA escrow, Reflector, Gaian XDR verifier)
│   └── cli/              # @tingi402/cli (bin: tingi402 — init, status, call, cashout)
├── scripts/
│   └── demo-video/       # Automated 60fps Apple Keynote launch video pipeline (Playwright + FFmpeg)
├── docs/                 # 6 living Software Engineering & SQA artifacts (WBS, RTM, Gantt, API, SQA, Demo)
├── .github/              # GitHub Actions CI (lint, format:check, typecheck, test, build) & PR template
└── .env.example          # Documented Stellar Testnet & SDK credentials template
```

---

## Deploy Your Own Instance

`apps/playground` is 100% stateless (zero persistent background daemons or Docker containers).

### Option A — Vercel (Primary Production: `https://tingi402.vercel.app`)

1. Import `https://github.com/r-json/Tingi402` in Vercel and set **Root Directory** to `apps/playground`.
2. Add the environment variables from [`.env.example`](.env.example) in Vercel Project Settings.
3. Add your production URL under **Cavos Dashboard → App → Settings → Callback URLs**.
4. Deploy! (`apps/playground/vercel.json` + `maxDuration = 60` are pre-configured.)

### Option B — Render Blueprint (`render.yaml`)

1. Open `https://dashboard.render.com/blueprints` → **New Blueprint Instance** → select `r-json/Tingi402`.
2. Fill in the prompted `sync: false` secrets from your `.env` and click **Apply**.

---

## Software Engineering & Quality Documentation

- [01 — Project Planning, WBS & Risk Analysis](docs/01-project-planning-and-risk-analysis.md)
- [02 — Requirements Specification, Backlog & Traceability Matrix](docs/02-requirements-and-backlog.md)
- [03 — Gantt Schedule & 4-Sprint Plan](docs/03-gantt-and-sprint-plan.md)
- [04 — Engineering Standards, Clean Code Baselines & API/SDK Spec](docs/04-engineering-standards-and-api-spec.md)
- [05 — SQA Plan & Living Sprint Test Execution Reports](docs/05-sqa-plan-and-test-reports.md)
- [06 — Tingi402 Apple Keynote Launch Film Script & Pipeline](docs/06-demo-video-script.md)

---

<div align="center">

**Built for the Build Your Bridge: Hackathon** · Tracks: _Open / Builder Tools_ + _Stellar Payments with Fystack & Gaian_

</div>
