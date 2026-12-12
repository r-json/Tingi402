# Tingi402

**5-line TypeScript middleware, CLI, and interactive Stellar Testnet Playground that lets developers in emerging markets (Philippines, LatAm, Türkiye) monetize any REST API, microservice, or AI tool per request on Stellar — without Stripe.**

> **Built for the Build Your Bridge: Hackathon (Dec 2026)**  
> **Tracks:** Build Your Bridge — Open / Builder Tools **+** Stellar Payments with Fystack & Gaian  
> **Architecture:** 100% TypeScript `pnpm` monorepo · Zero custom Rust/Circom · 5 audited Stellar ecosystem tools · 38/38 automated Vitest tests (incl. 19 adversarial XDR tamper tests) · 12+ confirmed live Stellar Testnet transactions.

---

## Why Tingi402? ("Tingi" = Micro-Unit Retail)

Developers in the Philippines, LatAm, and Türkiye face three blockers when monetizing APIs and AI tools globally:

1. **No Stripe / No \$0.01 billing:** Card processors reject local developers or eat 100% of micro-calls in fixed fees.
2. **No trust for heavier async jobs:** Callers hesitate to pre-pay \$1.00 for batch OCR, scraping, or AI generation when an API might time out or crash with HTTP `500`.
3. **Trapped crypto revenue + blind-signing risk:** Earned USDC needs a safe off-ramp to local QR rails (GCash / QRPh) without blindly signing opaque XDR payloads.

**Tingi402 solves all three in one ergonomic developer workflow:**

- **Mode A — Instant Micropayments (`mode: "x402"`):** Charge \$0.001–\$0.05 USDC per HTTP call via **Stellar `x402`** (`@x402/stellar`) with ~5-second finality, **0 XLM buyer gas** via OpenZeppelin's sponsored Testnet facilitator, and live **Reflector SEP-40** `XLM/USD` reference conversion.
- **Mode B — Programmable API SLA Escrow (`mode: "sla-escrow"`):** Lock \$1.00 USDC in a non-custodial **Trustless Work Single-Release Escrow** on Soroban. Healthy `200 OK` within `slaTimeoutMs` stamps a deterministic `SHA-256` output proof on-chain and releases funds; a `500` crash or timeout flags an SLA breach, opens a dispute, and refunds the caller.
- **Mode C — Safe Local QR Cash-Out (`tingi402 cashout` + Tab 3):** Parse Philippine QRPh / GCash EMVCo QRs and fetch live `USDC -> PHP` FX via **Gaian v2 (`chainId: 148`)**, guarded by a strict **6-Point Anti-Blind-Signing Stellar XDR Verifier** that rejects tampered memos, amounts, assets, deposit addresses, source accounts, multi-op injections, or expired orders before any key ever signs.

---

## System Architecture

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
    MW -->|"Mode A: Instant $0.01"| X402
    MW -->|"Live XLM/USD + FX"| Ref
    MW -->|"Mode B: $1.00 SLA + SHA-256 / Dispute"| TW
    Play -->|"Mode C: Live parseQr + FX"| Gaian
    Gaian -->|"Deposit XDR"| Guard
    Guard -->|"6/6 Pass Only"| Wallet
```

---

## 5-Line Developer Quickstart

### Next.js 15 App Router (`@tingi402/middleware/next`)

```ts
import { withTingi402 } from "@tingi402/middleware/next";

export const POST = withTingi402(
  {
    mode: "x402", // or "sla-escrow"
    priceUsd: "0.01",
    payTo: process.env.TINGI402_PAY_TO!,
    network: "stellar:testnet",
    slaTimeoutMs: 15_000, // enforced in "sla-escrow" mode
  },
  async (req, ctx) => {
    // ctx.payment includes verified txHash, explorerUrl, payer, mode & escrowContractId
    return Response.json({ ok: true, txHash: ctx.payment.txHash });
  }
);
```

### Express (`@tingi402/middleware/express`)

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

---

## Audited Stellar Ecosystem Stack (Zero Custom Rust)

| Layer                     | Audited Tool / SDK                                                                                          | Live Stellar Testnet Identifier / Endpoint                                                                                                            | Role in Tingi402                                                                                                                     |
| :------------------------ | :---------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------- |
| **Instant Micropayments** | `@x402/stellar`, `@x402/core`, `@x402/fetch`, `@x402/express` (`2.34.0`) + OpenZeppelin Testnet Facilitator | `https://channels.openzeppelin.com/x402/testnet` · USDC SAC `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`                                | HTTP `402` challenge → Soroban `SignAuthEntry` → gasless facilitator settlement (`0 XLM` buyer gas)                                  |
| **Async API SLA Escrow**  | `@trustless-work/escrow` (`3.0.5`) + Dev REST API                                                           | `https://dev.api.trustlesswork.com` · USDC Issuer `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`                                          | Non-custodial Single-Release Soroban escrow (`deploy -> fund -> SHA-256 proof -> approve -> release` OR `dispute -> resolve refund`) |
| **On-Chain Oracle**       | Reflector SEP-40 (read-only Soroban RPC)                                                                    | CEX/DEX (`XLM/USD`): `CCYOZJCOPG34LLQQ7N24YXBM7LL62R7ONMZ3G6WZAAYPB5OYKOMJRN63` · Fiat FX: `CCSSOHTBL3LEWUCBBEB5NJFC2OKFRC74OWEIJIZLRJBGAAU4VMU5NV4W` | Live 14-decimal `i128` `XLM/USD` + `BRL`/`MXN`/`EUR` reference rates with automatic contract fallback                                |
| **Embedded Wallet**       | Cavos (`@cavos/kit@0.6.2`) + Freighter + Sandbox                                                            | Classic Stellar `G...` Ed25519 via Cavos Vault                                                                                                        | Hardware-isolated Google / GitHub / Email onboarding with 0-XLM sponsored `create()` & `addTrustline()`                              |
| **Local QR Cash-Out**     | Gaian v2 (`@gaian-network/sdk@2.0.0`) + Custom XDR Guard                                                    | `https://api.gaian.network` (`chainId: 148`, `country: "PH"`)                                                                                         | Live PH QRPh / GCash `parseQr` + live `USDC -> PHP` FX + honest `gaian_kyc_required` + 6-point anti-blind-signing XDR audit          |

---

## Verified Live Stellar Testnet Proofs

Every core payment, oracle, escrow release, and escrow dispute refund has been executed live on Stellar Testnet:

### 1. Instant `x402` Sponsored Micropayments (`0 XLM` Buyer Gas)

| Flow                                          | Verified Effect                                                     | Stellar Expert Proof                                                                                                              |
| :-------------------------------------------- | :------------------------------------------------------------------ | :-------------------------------------------------------------------------------------------------------------------------------- |
| Testnet SDEX Bootstrap (`pnpm setup:testnet`) | Swapped Friendbot XLM → `10.0000000` Testnet USDC                   | [`2cf12198...f6972`](https://stellar.expert/explorer/testnet/tx/2cf12198e1d32dbb20274bb2efe22ac2e371e0aa39df761477dfef27223f6972) |
| CLI `x402` Payment (`pnpm verify:x402`)       | Buyer `10.00 -> 9.99 USDC` (**XLM unchanged**), Seller `+0.01 USDC` | [`482b0536...906e9`](https://stellar.expert/explorer/testnet/tx/482b053661847d4d8041886f1e767f8fbc4fe0c08be2ce560a3befc55cd906e9) |
| Playground Tab 1 (`POST /api/demo/x402-pay`)  | Buyer `9.99 -> 9.98 USDC` (**XLM unchanged**), settled in `11.03s`  | [`cf4cb2a9...d5cd5`](https://stellar.expert/explorer/testnet/tx/cf4cb2a9cfed7fbf1d601f5df421d942dfba51333e5ef00d1f9da1a4923d5cd5) |

### 2. Trustless Work API SLA Escrow — Path A (Healthy `200 OK` → \$1.00 Release)

- **Escrow Contract:** `CALVWHKBNQJTZNGIVE2YQNRREKTR54BRK6DH4WW3B4DOJE3SO4OHAYUC` ([Trustless Work Viewer](https://viewer.trustlesswork.com/CALVWHKBNQJTZNGIVE2YQNRREKTR54BRK6DH4WW3B4DOJE3SO4OHAYUC))

| Step                                         | Stellar Expert Proof                                                                                                              |
| :------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------- |
| Deploy Single-Release Escrow                 | [`9310ff17...d87f1`](https://stellar.expert/explorer/testnet/tx/9310ff1745e0524343f53de6d987dccea1d4d53e62c3352e18cc15c6299d87f1) |
| Fund \$1.00 Testnet USDC                     | [`4093b268...10226`](https://stellar.expert/explorer/testnet/tx/4093b26838708b0626b2252335ddaa041d77c51ee349c066172d66b1dfc10226) |
| Stamp Canonical `SHA-256` Proof in Milestone | [`7e6d5109...9a695`](https://stellar.expert/explorer/testnet/tx/7e6d5109e8fe626180c059e77cac9d59a5e1123c9cda9c23c8cf4c8a2539a695) |
| Caller Approves Milestone                    | [`bef2f35d...aee82`](https://stellar.expert/explorer/testnet/tx/bef2f35d5e32f9cf6eaa5a7da01c38150acd7c55808ac7316d8f72e3069aee82) |
| Release \$1.00 USDC to API Provider          | [`bf0ef22e...19b1b`](https://stellar.expert/explorer/testnet/tx/bf0ef22efc39452df9d13a546801ae110766167d5e691464eb23751375b19b1b) |

### 3. Trustless Work API SLA Escrow — Path B (Simulated `500` Crash → \$1.00 Refund)

- **Escrow Contract:** `CDYFFZKL74VLI44VKKNPKVXBNRMJ7CT2M3GZV2I4D5SZWLRJBL2PTIJ6` ([Trustless Work Viewer](https://viewer.trustlesswork.com/CDYFFZKL74VLI44VKKNPKVXBNRMJ7CT2M3GZV2I4D5SZWLRJBL2PTIJ6))

| Step                                                | Stellar Expert Proof                                                                                                              |
| :-------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------- |
| Deploy Single-Release Escrow                        | [`a76b6222...cb292`](https://stellar.expert/explorer/testnet/tx/a76b62228f4cbac5cdb396c96de73b70bf5781f296802633750113aec9ecb292) |
| Fund \$1.00 Testnet USDC                            | [`443e16bf...7abc0`](https://stellar.expert/explorer/testnet/tx/443e16bf74f490152837e9d518207fbc2edd8d792a23474bf15d04369a47abc0) |
| Caller Starts SLA Breach Dispute                    | [`0b0a309a...299e7`](https://stellar.expert/explorer/testnet/tx/0b0a309a64fc5d48957bd545ced08118dfebe1f03f174d3d070ca1494ac299e7) |
| Arbiter Resolves Dispute & Refunds \$1.00 to Caller | [`5f1a1cac...8b7d5`](https://stellar.expert/explorer/testnet/tx/5f1a1cac5c0619ea0680ee7120584717e7252da2296c3b62915f30962718b7d5) |

### 4. Live Gaian v2 Production API & 6-Point XDR Verifier

- **Live `GET /api/v2/exchange-rate?country=PH&settlementCurrency=USDC`:** `1 USDC = 63.5145 PHP` (`routeId: 7`, `requestId: d0002562-1df7-4e27-8bf6-02781d30663a`)
- **Live `POST /api/v2/parseQr` (PH QRPh / GCash):** `qrProvider: "qrph"`, `bankBin: "INSTAPAY_QR_P2P"`, `accountNumber: "gcash"` (`requestId: 758b750e-9d5b-42f2-8f13-5b690bfdca42`)
- **Zero Blind Signing Guarantee:** `verifyGaianStellarTx` (`packages/middleware/src/gaian-verifier.ts`) is backed by **19 automated Vitest security tests** (`packages/middleware/test/gaian-verifier.test.ts`) proving deterministic rejection of 1-character memo mutations, wrong memo types, spoofed token issuers, ±1 stroop amount changes, swapped deposit addresses, operation-level source spoofing, multi-operation injection, expired/unbounded timebounds, and FeeBump envelopes.

---

## Monorepo Structure

```text
Tingi402/
├── packages/
│   ├── middleware/   # @tingi402/middleware (x402, SLA escrow, Reflector, Gaian verifier & client)
│   └── cli/          # @tingi402/cli (bin: tingi402 — init, status, call, cashout)
├── apps/
│   └── playground/   # Next.js 15 App Router interactive 3-tab Testnet Playground (Vercel-ready)
├── docs/             # 6 living Software Engineering & SQA artifacts (WBS, RTM, Gantt, API, SQA, Demo)
├── .github/          # GitHub Actions CI (lint, format:check, typecheck, test, build) & PR template
└── .env.example      # Documented Stellar Testnet & SDK credentials template
```

---

## 2-Minute Local Setup & Verification

```bash
# 1. Install workspace dependencies (Node >= 20, pnpm 10)
pnpm install

# 2. Configure Testnet credentials (see .env.example for free faucet/key links)
cp .env.example .env

# 3. Bootstrap Testnet wallets & USDC trustlines via Friendbot + SDEX
pnpm setup:testnet

# 4. Run full static + unit + build quality gate (38/38 Vitest tests, 0 ESLint errors)
pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build

# 5. Execute live Stellar Testnet proofs
pnpm verify:x402              # Live $0.01 x402 payment (0 XLM buyer gas)
pnpm verify:sla               # Live $1.00 Trustless Work Healthy Release
pnpm verify:sla -- --crash    # Live $1.00 Trustless Work 500 Crash Dispute Refund

# 6. Launch the 3-tab Testnet Playground at http://localhost:3000
pnpm dev
```

---

## `@tingi402/cli` Walkthrough

```bash
# Check Horizon XLM/USDC balances + live Reflector SEP-40 XLM/USD price
pnpm tingi402 status

# Scaffold a sample .env and 5-line paid Next.js route in any folder
pnpm tingi402 init --dir ./my-paid-api

# Auto-pay any Tingi402 x402 endpoint from terminal or AI agent (with USD spend cap)
pnpm tingi402 call \
  --url http://localhost:3000/api/demo/receipt-ocr \
  --method POST \
  --data '{"receiptText":"JOLLIBEE BGC TOTAL PHP 245.00"}' \
  --max-usd 0.05

# Parse PH QRPh/GCash via live Gaian v2, fetch live PHP FX, and run 6-point XDR audit
pnpm tingi402 cashout --amount 5.00

# Prove anti-blind-signing protection: mutates memo by 1 char and exits with code 1 (BLOCKED)
pnpm tingi402 cashout --amount 5.00 --tamper
```

---

## Deploying `apps/playground` (Render Blueprint or Vercel)

`apps/playground` is 100% stateless (zero persistent background daemons or Docker containers).

### Option A — Render Free Web Service (Recommended — Zero Serverless Timeout Limits)

Includes [render.yaml](render.yaml) (Node 20, Singapore region, health check on `/api/wallet/status`, no 10s serverless timeout for multi-tx Soroban SLA escrows):

1. Open `https://dashboard.render.com/blueprints` → **New Blueprint Instance** → select `r-json/Tingi402`.
2. Fill in the prompted `sync: false` secrets from your `.env` (`X402_FACILITATOR_API_KEY`, `TINGI402_PAY_TO`, `DEMO_CLIENT_SECRET`, `NEXT_PUBLIC_TRUSTLESS_WORK_API_KEY`, `TRUSTLESS_WORK_ARBITER_SECRET`, `NEXT_PUBLIC_CAVOS_APP_ID`, `GAIAN_API_KEY`, `GAIAN_API_SECRET`) — all public Testnet defaults are pre-populated.
3. Click **Apply**, then add your live `https://tingi402.onrender.com` URL under **Cavos Dashboard → App → Settings → Callback URLs**.

### Option B — Vercel

Includes [apps/playground/vercel.json](apps/playground/vercel.json) plus `maxDuration = 60` on all Stellar Testnet settlement routes:

1. Import `https://github.com/r-json/Tingi402` in Vercel and set **Root Directory** to `apps/playground`.
2. Add the environment variables from [.env.example](.env.example) in Vercel Project Settings.
3. Add your live `https://<your-project>.vercel.app` URL under **Cavos Dashboard → App → Settings → Callback URLs**.
4. Deploy!

---

## Software Engineering & Quality Documentation

- [01 — Project Planning, WBS & Risk Analysis](docs/01-project-planning-and-risk-analysis.md)
- [02 — Requirements Specification, Backlog & Traceability Matrix](docs/02-requirements-and-backlog.md)
- [03 — Gantt Schedule & 4-Sprint Plan](docs/03-gantt-and-sprint-plan.md)
- [04 — Engineering Standards, Clean Code Baselines & API/SDK Spec](docs/04-engineering-standards-and-api-spec.md)
- [05 — SQA Plan & Living Sprint Test Execution Reports](docs/05-sqa-plan-and-test-reports.md)
- [06 — 2.5-Minute Hackathon Demo Video Script](docs/06-demo-video-script.md)
