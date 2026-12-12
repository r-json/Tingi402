# 04 — Engineering Standards, Code Quality & API/SDK Specification

> **Project:** Tingi402 (`https://github.com/r-json/Tingi402`)  
> **Enforced Tooling:** ESLint 9 (`eslint.config.mjs`), Prettier 3 (`.prettierrc`), TypeScript 5.8 (`tsconfig.base.json`), GitHub Actions (`.github/workflows/ci.yml`)  
> **Last Updated:** December 13, 2026 (Sprint 3 Day 5 Complete)

---

## 1. Mandatory Coding Standards vs. Coding Guidelines

### 1.1 Mandatory Coding Standards (CI-Enforced — Build Fails on Violation)

Derived from empirical Clean Code baselines (_Clean Code In Practice_, arXiv:2507.19721; _Clean Code, Better Models_, ACM TOSEM 2026) and enforced automatically by `eslint.config.mjs` and `.prettierrc`:

| Rule / Check                        | Configured Threshold                                                                                       | Enforcing Tool | Rationale                                                                                                                    |
| :---------------------------------- | :--------------------------------------------------------------------------------------------------------- | :------------- | :--------------------------------------------------------------------------------------------------------------------------- |
| `max-lines-per-function`            | `<= 40` LOC (`skipBlankLines: true`, `skipComments: true`; relaxed only for `test/**` `describe` wrappers) | ESLint         | Prevents Long Method smell and enforces single-responsibility decomposition across handlers, adapters, and React components. |
| `complexity`                        | `<= 10` cyclomatic complexity                                                                              | ESLint         | Limits branching depth per function to keep payment, escrow, and XDR verification logic auditable and testable.              |
| `max-lines`                         | `<= 300` LOC per file (target `<= 250`)                                                                    | ESLint         | Prevents God Modules (e.g., Sprint 1 split `x402-gate.ts` and `InstantX402Tab.tsx` into focused modules).                    |
| `max-params`                        | `<= 3` positional parameters                                                                               | ESLint         | Forces typed options objects (`params: { ... }`) beyond 3 inputs, eliminating argument-order bugs in financial functions.    |
| `@typescript-eslint/no-unused-vars` | `"error"` (`^_` ignore pattern)                                                                            | ESLint         | Eliminates Dead Code and accidental ignored return values or error bindings.                                                 |
| `no-warning-comments`               | `"error"` (`todo`, `fixme`, `xxx`)                                                                         | ESLint         | Bans orphan `// TODO` or `// FIXME` stubs from shipping in committed code.                                                   |
| `printWidth` / Formatting           | `100` chars, 2-space indent, semicolons, double quotes, LF endings                                         | Prettier       | Deterministic diffs across solo commits and PR reviews.                                                                      |
| Strict TypeScript                   | `"strict": true`, `"noUncheckedIndexedAccess": true`                                                       | `tsc --noEmit` | Eliminates implicit `any` and unchecked array/index dereferences.                                                            |
| Secret Isolation                    | `.env*` ignored (`!.env.example`)                                                                          | `.gitignore`   | Prevents accidental commit of Stellar `S...` private keys or facilitator/Gaian API secrets.                                  |

### 1.2 Engineering Guidelines (Team & Solo Review Best Practices)

- **Verify Live SDK Signatures Before Coding:** Always check official docs / `llms.txt` and inspect installed `.d.mts` declarations before writing imports (never guess SDK method names or contract addresses).
- **Single Source of Truth for Constants & Schemas:** Define Stellar network constants, USDC SAC addresses, Reflector contracts, and Zod schemas once inside `packages/middleware/src/types.ts` and import everywhere else.
- **Pure Domain Helpers vs. Side-Effect Shells:** Keep cryptographic hashing, price decoding (`decodeSep40Price`), receipt parsing (`parsePhilippineReceipt`), and XDR auditing (`verifyGaianStellarTx`) pure and deterministic so Vitest tests run offline in milliseconds.
- **Atomic Conventional Commits:** Format every commit as `<type>(<scope>): <imperative summary>` (`feat`, `fix`, `refactor`, `docs`, `test`, `chore`). Never rewrite or force-push `main`.
- **Stateless Vercel-First Route Handlers:** Never run blocking network or env-validation throws at module import time in Next.js `route.ts` files; lazily initialize handlers and mark dynamic endpoints `export const dynamic = "force-dynamic"`.

---

## 2. Program Documentation Standards

1. **Public SDK Exports (`packages/middleware/src/*.ts`):** Document public factories (`withTingi402`, `tingi402`, `createX402Gate`, `getXlmUsdPrice`, `verifyGaianStellarTx`) with concise TSDoc comments stating parameters, return contracts, and security guarantees.
2. **Non-Obvious Invariants Only:** Comment _why_ (e.g., why `READONLY_SIMULATION_SOURCE` is a zero-weight dummy account, why `inProcessFetch` avoids Vercel Deployment Protection loopback), never _what_ obvious code lines do.
3. **Living `/docs/` Sync:** Whenever an API route, exported SDK symbol, or sprint milestone ships, update `docs/02-requirements-and-backlog.md` (RTM), `docs/04-engineering-standards-and-api-spec.md`, and `docs/05-sqa-plan-and-test-reports.md` inside the same PR.

---

## 3. `@tingi402/middleware` Public SDK Specification

### 3.1 Package Entrypoints (`packages/middleware/package.json`)

| Import Path                    | Primary Exports                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Target Runtime                      |
| :----------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :---------------------------------- |
| `@tingi402/middleware`         | `tingi402`, `createX402Gate`, `createSlaEscrowGate`, `createTrustlessWorkClient`, `signTrustlessWorkXdr`, `canonicalizeJson`, `computeCanonicalSha256`, `verifyCanonicalSha256`, `evaluateSlaOutcome`, `buildMilestoneEvidence`, `trustlessWorkViewerUrl`, `createX402FacilitatorClient`, `createTingi402FetchClient`, `FetchRequestAdapter`, `decodePaymentRequiredHeader`, `decodePaymentResponseHeader`, `decodePaymentSignatureHeader`, `getReflectorPrice`, `getXlmUsdPrice`, `getReflectorFxRate`, `convertUsdToXlm`, `decodeSep40Price`, `encodeReflectorAssetScVal`, `stellarExpertTxUrl`, `normalizePriceUsd`, `resolveTingi402Config`, Stellar & Trustless Work constants & Zod schemas | Node.js >= 20 (ESM + CJS + `.d.ts`) |
| `@tingi402/middleware/next`    | `withTingi402` (both `"x402"` and `"sla-escrow"`), plus re-exports of `types.ts`, `reflector.ts`, `sla-proof.ts`, `trustless-work-client.ts`, `sla-escrow-gate.ts`, and x402 client/header helpers                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Next.js 15 App Router               |
| `@tingi402/middleware/express` | `tingi402Express`, `withTingi402Express` (both `"x402"` and `"sla-escrow"`), `Tingi402ExpressRequest`, `Tingi402ExpressHandler`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Express 4 / 5                       |

### 3.2 Core Configuration Contract (`packages/middleware/src/types.ts`)

```ts
export interface Tingi402Config {
  mode: "x402" | "sla-escrow";
  priceUsd: string; // Positive decimal up to 7 decimals: "0.01" or "$0.01"
  payTo: string; // Validated Stellar G..., C..., or M... destination
  network?: "stellar:testnet" | "stellar:pubnet"; // Default: "stellar:testnet"
  description?: string;
  mimeType?: string; // Default: "application/json"
  facilitatorUrl?: string; // Default: OpenZeppelin Testnet facilitator
  facilitatorApiKey?: string; // Default: env X402_FACILITATOR_API_KEY
  facilitatorTimeoutMs?: number; // Default: 30_000
  maxTimeoutSeconds?: number; // Default: 300
  asset?: string; // Optional SEP-41 contract override; defaults to network USDC SAC
  settlementTiming?: "before-handler" | "after-handler"; // Default: "before-handler"
  slaTimeoutMs?: number; // Default: 15_000 (enforced in "sla-escrow" mode)
  trustlessWorkApiUrl?: string; // Default: https://dev.api.trustlesswork.com (Testnet)
  trustlessWorkApiKey?: string; // Default: env NEXT_PUBLIC_TRUSTLESS_WORK_API_KEY
  verifyEscrowBalance?: boolean; // Default: true (verifies funded escrow balance >= priceUsd)
}
```

### 3.3 Handler Payment Context (`ctx.payment`)

```ts
export interface Tingi402PaymentContext {
  mode: "x402" | "sla-escrow";
  network: "stellar:testnet" | "stellar:pubnet";
  txHash: string | null; // 64-hex Stellar transaction hash once settled
  explorerUrl: string | null; // https://stellar.expert/explorer/testnet/tx/{txHash}
  payer: string; // Verified Stellar G... or C... payer address
  payTo: string;
  priceUsd: string; // Normalized without "$", e.g. "0.01"
  asset: string; // SEP-41 USDC SAC contract ID
  amountAtomic: string; // 7-decimal atomic units, e.g. "100000" for $0.01
  feesSponsored: boolean; // true when OpenZeppelin sponsors network fees
  settleResponse?: SettleResponse;
  escrowContractId?: string; // Populated in "sla-escrow" mode (Sprint 2)
  slaDeadlineMs?: number; // Populated in "sla-escrow" mode (Sprint 2)
}
```

### 3.4 Verified Stellar Testnet Constants (`packages/middleware/src/types.ts`)

| Constant                                | Verified Value                                                                               |
| :-------------------------------------- | :------------------------------------------------------------------------------------------- |
| `STELLAR_NETWORKS.TESTNET`              | `stellar:testnet`                                                                            |
| `STELLAR_TESTNET_RPC_URL`               | `https://soroban-testnet.stellar.org`                                                        |
| `STELLAR_TESTNET_HORIZON_URL`           | `https://horizon-testnet.stellar.org`                                                        |
| `STELLAR_TESTNET_USDC_ISSUER`           | `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`                                   |
| `STELLAR_TESTNET_USDC_SAC`              | `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`                                   |
| `DEFAULT_X402_TESTNET_FACILITATOR_URL`  | `https://channels.openzeppelin.com/x402/testnet`                                             |
| `DEFAULT_REFLECTOR_TESTNET_CONTRACT`    | `CCYOZJCOPG34LLQQ7N24YXBM7LL62R7ONMZ3G6WZAAYPB5OYKOMJRN63` _(CEX/DEX: `XLM/USD`)_            |
| `DEFAULT_REFLECTOR_TESTNET_FX_CONTRACT` | `CCSSOHTBL3LEWUCBBEB5NJFC2OKFRC74OWEIJIZLRJBGAAU4VMU5NV4W` _(FX: `BRL`, `MXN`, `EUR`, etc.)_ |
| `DEFAULT_TRUSTLESS_WORK_DEV_URL`        | `https://dev.api.trustlesswork.com`                                                          |
| `TRUSTLESS_WORK_VIEWER_BASE`            | `https://viewer.trustlesswork.com`                                                           |

---

## 4. Playground HTTP API Specification (`apps/playground/src/app/api/`)

### 4.1 Live Playground API Endpoints (Sprints 1–3 — All 11 Routes Live)

| Method & Route               | Auth / Gate                                                               | Request Payload / Query                                                     | Response Contract                                                                                                                                                                                                                                                                    |  Status  |
| :--------------------------- | :------------------------------------------------------------------------ | :-------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------: |
| `POST /api/demo/receipt-ocr` | `withTingi402` (`mode: "x402"`, `priceUsd: "0.01"`)                       | `{ receiptText?: string }`                                                  | **Unpaid (`402`):** `PAYMENT-REQUIRED` header + JSON payment metadata.<br>**Paid (`200`):** `PAYMENT-RESPONSE` + `X-Tingi402-Tx` + `Cache-Control: private` + `{ ok, service, parsed, payment }`.<br>**Unconfigured (`503`):** `{ error: "server_not_configured" }`.                 | **Live** |
| `POST /api/demo/x402-pay`    | Server-assisted Testnet Sandbox caller (`DEMO_CLIENT_SECRET`)             | `{ receiptText?: string }`                                                  | Runs full in-process `402 -> SignAuthEntry -> OpenZeppelin Settle -> 200 OK` via `x402-trace-runner.ts`. Returns `{ ok, elapsedMs, challenge402, signatureTrace, settlement, balances, apiResponse }`.                                                                               | **Live** |
| `POST /api/demo/async-job`   | `withTingi402` (`mode: "sla-escrow"`, `priceUsd: "1.00"`, `slaTimeoutMs`) | `{ batchName?, simulateCrash?, simulateTimeout? }` + `X-Tingi402-Escrow-Id` | **Missing/underfunded escrow (`402`):** `{ error: "escrow_required" }`.<br>**Healthy (`200`):** `X-Tingi402-Output-Sha256`, `X-Tingi402-Sla-Status: fulfilled`, `X-Tingi402-Dispute-Eligible: false`.<br>**Crash/Timeout (`500`/`504`):** `X-Tingi402-Dispute-Eligible: true`.       | **Live** |
| `POST /api/demo/sla-escrow`  | Server-assisted Trustless Work lifecycle orchestrator                     | `{ outcome: "healthy" \| "crash", batchName?: string }`                     | Deploys & funds `$1.00` Single-Release Escrow, invokes `/api/demo/async-job` in-process, and executes either milestone proof -> approve -> release (`healthy`) or `startDispute` -> `resolveDispute` refund (`crash`). Returns contract ID, viewer URL, Tx steps, and balance diffs. | **Live** |
| `GET /api/oracle/xlm-usd`    | Public read-only Soroban RPC simulation                                   | `?usd=0.01` (optional, default `"0.01"`)                                    | `{ ok, source: "reflector-sep40", usdAmount, xlmAmount, xlmPerUsd, quote, fxReference[] }`. `Cache-Control: no-store`.                                                                                                                                                               | **Live** |
| `GET /api/wallet/status`     | Public read-only Horizon query (never returns secrets)                    | None                                                                        | `{ ok, network, facilitatorUrl, facilitatorConfigured, cavosConfigured, usdcSac, buyer, seller }` with live XLM/USDC balances & trustline booleans.                                                                                                                                  | **Live** |
| `GET /api/wallet/account`    | Public read-only Horizon lookup for Cavos / Freighter `G...` addresses    | `?address=G...` (StrKey-validated)                                          | `{ ok: true, account }` with live Testnet XLM/USDC balances, trustline status, and Stellar Expert link.                                                                                                                                                                              | **Live** |
| `POST /api/wallet/faucet`    | Testnet-only Friendbot funding helper for connected Cavos/Freighter keys  | `{ address: "G..." }`                                                       | Calls `https://friendbot.stellar.org/?addr=...` (handles already-funded gracefully) and returns updated Horizon `{ ok, funded, note, account }`.                                                                                                                                     | **Live** |
| `POST /api/gaian/parse-qr`   | Server-signed Gaian v2 HMAC (`GAIAN_API_KEY` + `GAIAN_API_SECRET`)        | `{ qrString: string, country?: "PH" }`                                      | Calls live Gaian v2 `parseQr` and returns `{ ok, environment, requestId, qrInfo }` (provider, bank BIN, account, country).                                                                                                                                                           | **Live** |
| `GET /api/gaian/rate`        | Server-signed Gaian v2 HMAC (`GET /api/v2/exchange-rate`)                 | `?country=PH&amountUsd=5.00`                                                | Returns live indicative `USDC -> PHP` exchange rate, `routeId`, and estimated fiat payout (`Cache-Control: no-store`).                                                                                                                                                               | **Live** |
| `POST /api/gaian/verify-xdr` | Live Gaian v2 `parseQr` + FX + KYC probe + 6-point XDR verifier           | `{ qrString?, usdcAmount?, country?, tamperMemo?: boolean }`                | Runs live `parseQr` & `exchange-rate`, surfaces honest `gaian_kyc_required` + Verified Offline Replay Mode when unverified, optionally mutates memo 1 char (`tamperMemo: true`), and returns full 6-point `verifyGaianStellarTx` audit report.                                       | **Live** |

---

## 5. Implemented Sprint 2 & Sprint 3 SDK Contracts

- **Trustless Work SLA Escrow (`packages/middleware/src/{sla-proof,trustless-work-client,sla-escrow-gate}.ts`, Implemented in Sprint 2):**
  - `canonicalizeJson(value)` / `computeCanonicalSha256(payload)` / `verifyCanonicalSha256(payload, expectedHex)` — deterministic key-sorted JSON serialization hashed with SHA-256.
  - `evaluateSlaOutcome(input)` — deterministic SLA evaluator classifying `"fulfilled"`, `"breached_timeout"`, `"breached_error"`, or `"breached_missing_proof"`.
  - `createTrustlessWorkClient({ apiUrl, apiKey, network })` — typed REST wrapper over `dev.api.trustlesswork.com` (`deploySingleRelease`, `fundEscrow`, `changeMilestoneStatus`, `approveMilestone`, `releaseFunds`, `startDispute`, `resolveDispute`, `getEscrowBalances`, `signAndSubmit`).
  - `createSlaEscrowGate(config, options)` — enforces `X-Tingi402-Escrow-Id`, funded balance, `slaTimeoutMs` (`504` timeout race), and canonical `SHA-256` proof response headers.
- **Gaian v2 Client & Non-Blind-Signing XDR Verifier (`packages/middleware/src/{gaian-verifier,gaian-replay,gaian-client}.ts`, Implemented in Sprint 3):**
  - `verifyGaianStellarTx(xdrBase64, expected)` — decodes Stellar XDR via `@stellar/stellar-sdk` and enforces all 6 mandatory invariants (`payerMatch`, `depositAddressMatch`, `assetMatch`, `amountExact`, `memoTextMatch`, `notExpired`) plus single-operation, op-source, and non-FeeBump protection.
  - `buildReplayGaianStellarXdr(params)` & `tamperGaianXdrMemo(xdrBase64)` — builds genuine Stellar Testnet replay XDRs and deterministic 1-character memo mutations.
  - `createTingiGaianClient({ apiKey, secretKey, environment })` — wraps `@gaian-network/sdk@2.0.0` for live `parseQr`, live `GET /api/v2/exchange-rate`, and honest `gaian_kyc_required` quote probing (`chainId: 148`).

---

## 6. Pull Request Code Review Checklist

Every PR merged into `main` (enforced via `.github/PULL_REQUEST_TEMPLATE.md`) MUST satisfy:

1. **Automated CI Green:** `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`, and `pnpm build` all pass on GitHub Actions.
2. **Clean Code Limits:** Every new/modified function `<= 40` LOC and cyclomatic complexity `<= 10`; every file `<= 300` LOC; `<= 3` params; zero unused vars; zero `// TODO` stubs.
3. **Traceability:** PR description links exact `FR-*`, `NFR-*`, and WBS task IDs, and updates `docs/02` and `docs/05`.
4. **Security & Honesty:** Zero secrets committed; no fake Testnet transactions; Gaian XDR flows strictly verified against all 6 anti-blind-signing checks; any `gaian_kyc_required` response reported honestly.
5. **Live Testnet Proof:** At least one clickable `https://stellar.expert/explorer/testnet/tx/{hash}` link attached whenever on-chain logic changes.
