<div align="center">

<br />

<a href="https://tingi402.vercel.app">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/tingi402-logo-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/tingi402-logo-light.svg" />
    <img src="docs/assets/tingi402-logo-light.svg" alt="Tingi402" height="52" />
  </picture>
</a>

<br />
<br />

`Inspired by Philippine tingi · Pay only for what you use · APAC ↔ LatAm ↔ Türkiye`

# Get paid `$0.01` every time someone calls your API

**Stripe for APIs — built for developers in countries where Stripe doesn't work.**  
Add a 5-line paywall to any API, verify provider reliability on a custom Soroban Rust contract, auto-refund crashed jobs, and cash out earnings via local QR rails (QRPh, PIX, PromptPay).

<br />

[![Try Live Demo](https://img.shields.io/badge/Try_Live_Demo-tingi402.vercel.app-FA5D19?style=for-the-badge&logo=vercel&logoColor=white)](https://tingi402.vercel.app/console)
[![Watch Demo Video](https://img.shields.io/badge/Watch_Demo-YouTube_Launch_Film-FF0000?style=for-the-badge&logo=youtube&logoColor=white)](https://youtu.be/WSNA2tZLyKk)
[![Stellar Testnet](https://img.shields.io/badge/Stellar_Testnet-6_Stellar_Tools-0A0A0A?style=for-the-badge&logo=stellar&logoColor=white)](#-under-the-hood--6-stellar-tools)
[![CI](https://img.shields.io/github/actions/workflow/status/r-json/Tingi402/ci.yml?branch=main&label=CI%20%7C%20TS%20%2B%20Rust&style=for-the-badge)](https://github.com/r-json/Tingi402/actions/workflows/ci.yml)
[![Tests](https://img.shields.io/badge/Tests-60_Vitest_%2B_11_Rust-10B981?style=for-the-badge&logo=vitest&logoColor=white)](#-run--verify-locally-step-by-step)

<br />

```bash
pnpm add @tingi402/middleware
```

[**Watch 2-Min Demo**](https://youtu.be/WSNA2tZLyKk) · [**Live Demo (`/console`)**](https://tingi402.vercel.app/console) · [**Soroban Contract**](https://stellar.expert/explorer/testnet/contract/CAO6OBG5ZYCT2PXKUUG3NGXPBNFISPC33OPXTCBDM44R7SYRUG4NFAPP) · [**3-Step Walkthrough**](#-how-it-works-in-3-steps) · [**5-Line Quickstart**](#-add-tingi402-in-5-lines)

</div>

---

## Summary

| Proof / Deliverable                                       | Verified Live Link / Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| :-------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Live App (Vercel)**                                     | [https://tingi402.vercel.app](https://tingi402.vercel.app) · Interactive 3-Step Console: [https://tingi402.vercel.app/console](https://tingi402.vercel.app/console)                                                                                                                                                                                                                                                                                                     |
| **Demo Video (2-Min Launch Film)**                        | [https://youtu.be/WSNA2tZLyKk](https://youtu.be/WSNA2tZLyKk)                                                                                                                                                                                                                                                                                                                                                                                                            |
| **Deployed Custom Soroban Contract (`TingiSlaRegistry`)** | [`CAO6OBG5ZYCT2PXKUUG3NGXPBNFISPC33OPXTCBDM44R7SYRUG4NFAPP`](https://stellar.expert/explorer/testnet/contract/CAO6OBG5ZYCT2PXKUUG3NGXPBNFISPC33OPXTCBDM44R7SYRUG4NFAPP) (`v1.1.0`, CAP-58 atomic `__constructor`) · [Upload Tx](https://stellar.expert/explorer/testnet/tx/c8cf36a66571075b1657af39a9c83766caab18a917f592e4e418c64cde14f570) · [Deploy Tx](https://stellar.expert/explorer/testnet/tx/21cddc3c048918b203f14dd9744aa5832ebb73aa31960edcc4ae7113650f1aa0) |
| **Proof 1 — `$0.01` Stellar `x402` Gasless Settlement**   | Buyer pays `0 XLM` gas: [`128b34f8...ba98f`](https://stellar.expert/explorer/testnet/tx/128b34f8bf26249f86ebd11fb5fa04d3b4590c06c17464344acad514072ba98f) (AI Agent) · [`cf4cb2a9...d5cd5`](https://stellar.expert/explorer/testnet/tx/cf4cb2a9cfed7fbf1d601f5df421d942dfba51333e5ef00d1f9da1a4923d5cd5) (Web)                                                                                                                                                          |
| **Proof 2 — `$1.00` Trustless Work Healthy Release**      | Escrow [`CALVWHKB...OHAYUC`](https://viewer.trustlesswork.com/CALVWHKBNQJTZNGIVE2YQNRREKTR54BRK6DH4WW3B4DOJE3SO4OHAYUC) · `200 OK` Release Tx [`bf0ef22e...19b1b`](https://stellar.expert/explorer/testnet/tx/bf0ef22efc39452df9d13a546801ae110766167d5e691464eb23751375b19b1b)                                                                                                                                                                                         |
| **Proof 3 — `$1.00` Trustless Work Crash Auto-Refund**    | Escrow [`CDYFFZKL...2PTIJ6`](https://viewer.trustlesswork.com/CDYFFZKL74VLI44VKKNPKVXBNRMJ7CT2M3GZV2I4D5SZWLRJBL2PTIJ6) · `500` Refund Tx [`5f1a1cac...8b7d5`](https://stellar.expert/explorer/testnet/tx/5f1a1cac5c0619ea0680ee7120584717e7252da2296c3b62915f30962718b7d5)                                                                                                                                                                                             |
| **Proof 4 — `TingiSlaRegistry` On-Chain Attestations**    | `Released` Tx [`9bcb321a...a49b04`](https://stellar.expert/explorer/testnet/tx/9bcb321a71773bcc15a71d20ad89f7d475071074c3bcecb31d96c0d0b6a49b04) · `Refunded` Tx [`5d12ab01...27dde1`](https://stellar.expert/explorer/testnet/tx/5d12ab01817f6459bd3991b8d70800674c72accc9714e520afd5cc3e1827dde1)                                                                                                                                                                     |
| **Ecosystem Tools Stack (6 Tools)**                       | `Custom Soroban Rust Contract (TingiSlaRegistry)` + `Stellar x402 (OpenZeppelin Channels)` + `Trustless Work` + `Reflector SEP-40 Pulse` + `Cavos / Varial (Freighter)` + `Gaian v2`                                                                                                                                                                                                                                                                                    |
| **Automated Quality Proof**                               | `cargo test` (**11/11**) + `cargo clippy -D warnings` + `cargo fmt --check` + **60/60 Vitest tests** + **0 ESLint violations** + [SDF Security Audit Checklist](docs/05-sqa-plan-and-test-reports.md#5-sdf-playbook--security-audit-checklist)                                                                                                                                                                                                                          |

<div align="center">

[![Watch the Tingi402 Launch Demo](https://img.youtube.com/vi/WSNA2tZLyKk/maxresdefault.jpg)](https://youtu.be/WSNA2tZLyKk)

_Click above to watch the 2-minute live Stellar Testnet walkthrough on YouTube — [https://youtu.be/WSNA2tZLyKk](https://youtu.be/WSNA2tZLyKk)_

</div>

---

## Why Tingi402?

In the Philippines, **_tingi_** means buying only the exact small amount you need instead of a whole bottle. Tingi402 brings _tingi_ pricing (`$0.01` per API call) to the web over standard HTTP `402` — pairing a 5-line TypeScript SDK with a **custom `#![no_std]` Soroban Rust SLA registry (`TingiSlaRegistry`)** and cross-border receipt corridors across **Manila (`PHP`) · Santiago (`CLP`) · Istanbul (`TRY`)**.

| Without Tingi402                                                             | With Tingi402                                                                                                         |
| :--------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------- |
| Blocked from Stripe without a US LLC or foreign bank account                 | Wrap any Next.js or Express route in **5 lines of TypeScript**                                                        |
| Forced to charge `$20/mo` subscriptions nobody buys just to test an API once | Earn **`$0.01` per request globally** — no credit cards or caller gas fees (`0 XLM`)                                  |
| Strangers & AI agents cannot verify API uptime before paying upfront         | Inspect **on-chain Soroban `ProviderStats`** + **Trustless Work escrow** auto-refunds `500` jobs                      |
| Crypto earnings stay trapped in a wallet with blind-signing risk             | Cash out safely via **APAC & LatAm QR rails (`PHP`, `BRL` PIX, `COP`, `ARS`, `THB`)** with a **6-point safety guard** |

---

## How It Works in 3 Steps

Try the full **ReceiptAI** loop live at **[tingi402.vercel.app/console](https://tingi402.vercel.app/console)** across **Manila (`PHP`)**, **Santiago (`CLP`)**, and **Istanbul (`TRY`)** receipts with live **`PHP · CLP · TRY · BRL · MXN`** bridge pricing.

### 1. Earn `$0.01` Per Call · [Try Step 1 →](https://tingi402.vercel.app/console?step=1)

One click settles `$0.01` USDC in ~5 seconds with **`0 XLM` buyer gas** and unlocks structured receipt JSON for **Jollibee BGC (`PHP`)**, **Mercury Drug (`PHP`)**, **Café Colmado Lastarria (`CLP`)**, or **Karaköy Güllüoğlu (`TRY`)**.  
`Stellar x402` · `OpenZeppelin Channels 0-Gas` · `Reflector SEP-40 Pulse` · `PHP · CLP · TRY · BRL · MXN`

<p align="center">
  <img src="docs/assets/step-1-x402.gif" alt="Step 1: Live $0.01 Stellar x402 pay-per-call settlement unlocking a receipt with 0 XLM gas" width="100%" />
</p>

<br />

### 2. Verify On-Chain Reliability & Auto-Refund Crashed Jobs · [Try Step 2 →](https://tingi402.vercel.app/console?step=2)

Lock `$1.00` in a neutral Trustless Work Soroban vault — **`200 OK`** releases payment, while a **`500` crash** auto-refunds the caller, and **every outcome is immutably attested on our custom Rust `TingiSlaRegistry` contract** to update the provider's live on-chain reliability score.  
`Trustless Work Escrow` · `TingiSlaRegistry (Soroban Rust)` · `SHA-256 Proof`

<p align="center">
  <img src="docs/assets/step-2-escrow.gif" alt="Step 2: Live $1.00 Trustless Work Soroban escrow auto-refunding a simulated 500 server crash" width="100%" />
</p>

<br />

### 3. Cash Out Safely to Local Currency (APAC & LatAm) · [Try Step 3 →](https://tingi402.vercel.app/console?step=3)

Convert USDC earnings via live **Gaian v2** rails across **Philippines (`PHP` · QRPh / GCash)**, **Brazil (`BRL` · PIX)**, **Colombia (`COP`)**, **Argentina (`ARS`)**, and **Thailand (`THB` · PromptPay)** — guarded by **6 pre-sign checks** that block tampered Order IDs. _(Chile `CLP` and Türkiye `TRY` off-ramps route via Stellar SEP-24/SEP-31 anchors since Gaian v2 does not yet list `CL`/`TR`.)_  
`Gaian v2` · `PH · BR · CO · AR · TH` · `6/6 Anti-Blind-Signing Guard`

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

### Step 3 — Autonomous AI Agent Payment in 15 Seconds (`@tingi402/cli`)

Run one command to watch an autonomous AI agent verify provider reliability on our deployed Soroban **`TingiSlaRegistry`** contract, probe **`HTTP 402`**, validate the price against **Reflector SEP-40**, sign a **`0 XLM` gas** `x402` payment, and settle USDC on Stellar Testnet:

```bash
pnpm tingi402 agent-check https://tingi402.vercel.app/api/demo/receipt-ocr --max-usd 0.05 --min-uptime-bps 5000
```

Other developer CLI commands:

```bash
pnpm tingi402 status                                          # Balances + live Reflector XLM/USD
pnpm tingi402 init --dir ./my-paid-api                        # Scaffold .env + 5-line route
pnpm tingi402 call --url https://tingi402.vercel.app/api/demo/receipt-ocr --max-usd 0.05
pnpm tingi402 cashout --amount 5.00                           # Live Gaian v2 local QR + 6/6 XDR check
pnpm tingi402 cashout --amount 5.00 --tamper                  # Proves 1-char tamper block (exit 1)
```

---

## Run & Verify Locally (Step-by-Step)

```bash
# 1. Clone & install workspace dependencies (Node >= 20, pnpm 10, Rust stable)
git clone https://github.com/r-json/Tingi402.git && cd Tingi402
pnpm install

# 2. Configure Testnet credentials (see .env.example for free faucet/key links)
cp .env.example .env

# 3. Bootstrap Testnet wallets & USDC trustlines via Friendbot + SDEX
pnpm setup:testnet

# 4. Run full Rust + TypeScript quality gate (11 Rust tests, 0 Clippy warnings, 60 Vitest tests, 0 ESLint errors)
(cd contracts/sla-registry && cargo test && cargo clippy --all-targets -- -D warnings && cargo fmt --check)
pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build

# 5. Execute live Stellar Testnet proofs
pnpm tingi402 agent-check https://tingi402.vercel.app/api/demo/receipt-ocr --max-usd 0.05
pnpm verify:x402              # Live $0.01 x402 payment (0 XLM buyer gas)
pnpm verify:sla               # Live $1.00 Trustless Work Healthy Release (200 OK)
pnpm verify:sla -- --crash    # Live $1.00 Trustless Work Crash Auto-Refund (500 Error)

# 6. Launch the interactive Playground at http://localhost:3000
pnpm dev
```

---

## Under the Hood · 6 Stellar Tools

```mermaid
flowchart LR
    Dev["API Caller / AI Agent / Judge"]
    Wallet["Cavos Embedded Wallet (0 XLM G...) / Varial (Freighter) / Sandbox"]
    Play["Tingi402 Next.js 15 Playground & @tingi402/cli"]
    MW["@tingi402/middleware (Next.js + Express)"]

    X402["Stellar x402 + OpenZeppelin Channels Facilitator"]
    Ref["Reflector SEP-40 Pulse Oracle (Stellar RPC)"]
    TW["Trustless Work Single-Release Escrow (Soroban)"]
    SLA["TingiSlaRegistry Custom Soroban Rust Contract"]
    Gaian["Gaian v2 API (PH · BR · CO · AR · TH · Chain 148)"]
    Guard["6-Point Anti-Blind-Signing XDR Verifier"]

    Dev --> Wallet --> Play --> MW
    MW -->|"Pre-Pay Uptime Check"| SLA
    MW -->|"Step 1: Instant $0.01"| X402
    MW -->|"Live XLM/USD + FX"| Ref
    MW -->|"Step 2: $1.00 SLA + SHA-256 / Dispute"| TW
    TW -->|"Immutable Release / Refund Attestation"| SLA
    Play -->|"Step 3: Live parseQr + FX"| Gaian
    Gaian -->|"Deposit XDR"| Guard
    Guard -->|"6/6 Pass Only"| Wallet
```

| Layer                     | Tool / Contract                                              | Role in Tingi402                                                                                                               |
| :------------------------ | :----------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------- |
| **On-Chain SLA Registry** | `TingiSlaRegistry` (`contracts/sla-registry`, `#![no_std]`)  | Custom Soroban Rust contract (`v1.1.0`, CAP-58 `__constructor`, 120d TTLs, checked math) storing SLA hashes & `bps`            |
| **Instant Micropayments** | `@x402/stellar` + OpenZeppelin Channels x402 Facilitator     | HTTP `402` challenge → Soroban `SignAuthEntry` → gasless USDC SAC settlement (`areFeesSponsored: true`, `0 XLM` gas)           |
| **Async API SLA Escrow**  | `@trustless-work/escrow` (`3.0.5`)                           | Non-custodial Single-Release Soroban escrow (`200 OK` SHA-256 release OR `500` crash auto-refund)                              |
| **On-Chain Oracle & FX**  | Reflector SEP-40 Pulse (Stellar RPC) + Corridor FX Reference | On-chain `XLM/USD`, `BRL/USD`, `MXN/USD` with `resolution()` staleness check + live `PHP` (Gaian v2) & `CLP`/`TRY` FX          |
| **Wallet & Signers**      | Cavos (`@cavos/kit@0.6.2`) + Varial (Freighter) + Sandbox    | Embedded Google/GitHub/Email 0-XLM accounts, SDF's Varial (formerly Freighter) extension, and 1-click Testnet sandbox          |
| **Local QR Cash-Out**     | Gaian v2 (`@gaian-network/sdk@2.0.0`) + 6-Point XDR Verifier | Live `parseQr` + FX across `PH` (QRPh/GCash), `BR` (PIX), `CO`, `AR`, `TH` (PromptPay) + 22-vector anti-blind-signing firewall |

<details>
<summary><strong>Verified Live Stellar Testnet Proofs (16+ Confirmed On-Chain Transactions)</strong></summary>

#### 1. Custom Soroban Rust Contract — `TingiSlaRegistry` (`v1.1.0`, SDF-Audited)

- **Contract ID:** [`CAO6OBG5ZYCT2PXKUUG3NGXPBNFISPC33OPXTCBDM44R7SYRUG4NFAPP`](https://stellar.expert/explorer/testnet/contract/CAO6OBG5ZYCT2PXKUUG3NGXPBNFISPC33OPXTCBDM44R7SYRUG4NFAPP) ([Stellar Lab](https://lab.stellar.org/r/testnet/contract/CAO6OBG5ZYCT2PXKUUG3NGXPBNFISPC33OPXTCBDM44R7SYRUG4NFAPP) · `7,669` bytes optimized WASM, hash `2672d5ee...db82ef`, SEP-46/SEP-55 `contractmeta!`)

| Flow                                                     | Verified On-Chain Effect                                                              | Stellar Expert Proof                                                                                                               |
| :------------------------------------------------------- | :------------------------------------------------------------------------------------ | :--------------------------------------------------------------------------------------------------------------------------------- |
| Upload WASM (`stellar contract upload`)                  | Installed `tingi_sla_registry.wasm` (`v1.1.0`) on Stellar Testnet                     | [`c8cf36a6...14f570`](https://stellar.expert/explorer/testnet/tx/c8cf36a66571075b1657af39a9c83766caab18a917f592e4e418c64cde14f570) |
| Atomic Deploy (`stellar contract deploy -- --admin ...`) | Instantiated `CAO6OBG5...4NFAPP` via CAP-58 `__constructor` (zero init front-running) | [`21cddc3c...0f1aa0`](https://stellar.expert/explorer/testnet/tx/21cddc3c048918b203f14dd9744aa5832ebb73aa31960edcc4ae7113650f1aa0) |
| Attest `Released` (`sla_release_proof_1`)                | Anchored `CALVWHKB...` SHA-256 hash → `1 Released · 0 Refunded` (`100.0%` uptime)     | [`9bcb321a...a49b04`](https://stellar.expert/explorer/testnet/tx/9bcb321a71773bcc15a71d20ad89f7d475071074c3bcecb31d96c0d0b6a49b04) |
| Attest `Refunded` (`sla_refund_proof_1`)                 | Anchored `CDYFFZKL...` crash hash → `1 Released · 1 Refunded` (`50.0%` uptime)        | [`5d12ab01...27dde1`](https://stellar.expert/explorer/testnet/tx/5d12ab01817f6459bd3991b8d70800674c72accc9714e520afd5cc3e1827dde1) |

#### 2. Instant `x402` Sponsored Micropayments (`0 XLM` Buyer Gas)

| Flow                                          | Verified Effect                                                     | Stellar Expert Proof                                                                                                              |
| :-------------------------------------------- | :------------------------------------------------------------------ | :-------------------------------------------------------------------------------------------------------------------------------- |
| Autonomous AI Agent (`tingi402 agent-check`)  | Verified Soroban SLA + Reflector + settled `$0.01` (`0 XLM` gas)    | [`128b34f8...ba98f`](https://stellar.expert/explorer/testnet/tx/128b34f8bf26249f86ebd11fb5fa04d3b4590c06c17464344acad514072ba98f) |
| CLI `x402` Payment (`pnpm verify:x402`)       | Buyer `10.00 -> 9.99 USDC` (**XLM unchanged**), Seller `+0.01 USDC` | [`482b0536...906e9`](https://stellar.expert/explorer/testnet/tx/482b053661847d4d8041886f1e767f8fbc4fe0c08be2ce560a3befc55cd906e9) |
| Playground Step 1 (`POST /api/demo/x402-pay`) | Buyer `9.99 -> 9.98 USDC` (**XLM unchanged**), settled on Testnet   | [`cf4cb2a9...d5cd5`](https://stellar.expert/explorer/testnet/tx/cf4cb2a9cfed7fbf1d601f5df421d942dfba51333e5ef00d1f9da1a4923d5cd5) |

#### 3. Trustless Work Escrow — Scenario A (`200 OK` → `$1.00` Release)

- **Contract:** [`CALVWHKB...OHAYUC`](https://viewer.trustlesswork.com/CALVWHKBNQJTZNGIVE2YQNRREKTR54BRK6DH4WW3B4DOJE3SO4OHAYUC) ·
  [Deploy](https://stellar.expert/explorer/testnet/tx/9310ff1745e0524343f53de6d987dccea1d4d53e62c3352e18cc15c6299d87f1) ·
  [Fund `$1.00`](https://stellar.expert/explorer/testnet/tx/4093b26838708b0626b2252335ddaa041d77c51ee349c066172d66b1dfc10226) ·
  [SHA-256 Proof](https://stellar.expert/explorer/testnet/tx/7e6d5109e8fe626180c059e77cac9d59a5e1123c9cda9c23c8cf4c8a2539a695) ·
  [Approve](https://stellar.expert/explorer/testnet/tx/bef2f35d5e32f9cf6eaa5a7da01c38150acd7c55808ac7316d8f72e3069aee82) ·
  [Release `$1.00`](https://stellar.expert/explorer/testnet/tx/bf0ef22efc39452df9d13a546801ae110766167d5e691464eb23751375b19b1b)

#### 4. Trustless Work Escrow — Scenario B (`500` Crash → `$1.00` Auto-Refund)

- **Contract:** [`CDYFFZKL...2PTIJ6`](https://viewer.trustlesswork.com/CDYFFZKL74VLI44VKKNPKVXBNRMJ7CT2M3GZV2I4D5SZWLRJBL2PTIJ6) ·
  [Deploy](https://stellar.expert/explorer/testnet/tx/a76b62228f4cbac5cdb396c96de73b70bf5781f296802633750113aec9ecb292) ·
  [Fund `$1.00`](https://stellar.expert/explorer/testnet/tx/443e16bf74f490152837e9d518207fbc2edd8d792a23474bf15d04369a47abc0) ·
  [Start Dispute](https://stellar.expert/explorer/testnet/tx/0b0a309a64fc5d48957bd545ced08118dfebe1f03f174d3d070ca1494ac299e7) ·
  [Resolve & Refund `$1.00`](https://stellar.expert/explorer/testnet/tx/5f1a1cac5c0619ea0680ee7120584717e7252da2296c3b62915f30962718b7d5)

#### 5. Live Gaian v2 API & 6-Point Anti-Blind-Signing Guard

- Live `GET /api/v2/exchange-rate` and `POST /api/v2/parseQr` verified across **Philippines (`PH` · `qrph`)**, **Brazil (`BR` · `pix`)**, **Colombia (`CO` · `COP`)**, **Argentina (`AR` · `ARS`)**, and **Thailand (`TH` · `thaiqr` PromptPay)**.
- Backed by **22 adversarial Vitest tests** (`gaian-verifier.test.ts` + `sdf-audit-hardening.test.ts`) rejecting 1-character memo mutations, excessive XLM fee burns, `pathPaymentStrictReceive` `sendMax` drains, muxed `M...` spoofing, Soroban `invokeHostFunction` injection, spoofed issuers, `±1` stroop edits, swapped deposit addresses, multi-op injections, expired timebounds, and FeeBump envelopes.

</details>

---

## Post-Hackathon · Mainnet & SCF Readiness

Tingi402 is architected to graduate cleanly from Stellar Testnet to Mainnet (`stellar:pubnet`) and the **Stellar Community Fund (SCF)**:

- **Zero-Code Mainnet Cutover (`stellar:pubnet`):** Switch `.env` to Circle's Mainnet USDC SAC (`CCW67TSZV3SSS2HXMBQ5JFGCKJNXKZM7UQUWUZPUTHXSTZLEO7SJMI75`), OpenZeppelin Channels Mainnet x402 Facilitator (`https://channels.openzeppelin.com/x402`), a production Mainnet Stellar RPC provider (per SDF's RPC Providers Directory), and Mainnet Reflector SEP-40 Pulse + Trustless Work contracts (with dual-oracle Chainlink Data Feeds fallback for high-value SLA vaults).
- **SEP-55 Verified Builds & TTL Operations:** Ship Mainnet `TingiSlaRegistry` releases through `stellar-expert/soroban-build-workflow` GitHub build attestations (`contractmetav0` `source_repo` + SEP-1 `home_domain`), paired with an automated `ExtendFootprintTTLOp` keeper and multisig/timelocked admin governance.
- **SCF Build Award & Soroban Security Audit Bank:** Apply to the **SCF Build Award** (`communityfund.stellar.org`) and qualify for an SDF-subsidized third-party audit via the **Soroban Security Audit Bank** (`stellar.org/grants-and-funding/soroban-audit-bank`), building on `cargo-scout-audit` and OpenZeppelin Soroban Security Detectors in CI.
- **Smart Accounts, High-Frequency Agents & Anchor Corridors:** Upgrade browser signers to `@stellar/varial-sdk` + **OpenZeppelin Smart Account Kit** (CAP-51 passkeys with per-agent spend-limit context rules), add **MPP Session mode** payment channels alongside `x402` for sub-cent burst traffic, and expand SEP-24/SEP-31 + Gaian v2 fiat corridors across PH, LatAm (`CLP`/`BRL`/`MXN`), and `TRY`.

---

## Monorepo & Documentation

```text
Tingi402/
├── contracts/sla-registry/ # Custom #![no_std] Soroban Rust contract (TingiSlaRegistry v1.1.0 + 11 tests)
├── apps/playground/        # Next.js 15 App Router landing (/) + 3-step console (/console)
├── packages/middleware/    # @tingi402/middleware (x402, SLA escrow & registry, Reflector, Gaian)
├── packages/cli/           # @tingi402/cli (init, status, call, agent-check, cashout)
├── scripts/demo-video/     # Automated 60fps Apple Keynote launch video pipeline
└── docs/                   # WBS, RTM, Gantt, API Spec, SQA & SDF Audit Reports, Demo Script
```

<details>
<summary><strong>Deploy to Vercel / Render & Read Full Software Engineering Docs</strong></summary>

- **Vercel (Primary):** Import `r-json/Tingi402`, set Root Directory to `apps/playground`, copy env vars from [`.env.example`](.env.example) (including `NEXT_PUBLIC_SLA_REGISTRY_CONTRACT_ID=CAO6OBG5ZYCT2PXKUUG3NGXPBNFISPC33OPXTCBDM44R7SYRUG4NFAPP`), and add your domain to Cavos Callback URLs.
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
