# 03 — Gantt Schedule & 4-Sprint Plan

> **Project:** Tingi402 (`https://github.com/r-json/Tingi402`)  
> **Timeline:** December 13 – December 20, 2026 (8 Days, 4 Gated Micro-Sprints)  
> **Deadline:** December 20, 2026 (Build Your Bridge Hackathon Submission)

---

## 1. Mermaid Gantt Chart (Dec 13 – Dec 20, 2026)

Every task and date window below maps **1-to-1** to the Sprint Plan table in Section 2 and the WBS in `docs/01-project-planning-and-risk-analysis.md`.

```mermaid
gantt
    title Tingi402 — 8-Day Solo Micro-Sprint Schedule (Dec 13–20, 2026)
    dateFormat YYYY-MM-DD
    axisFormat %b %d

    section Requirements & Design
    WBS, SDK Verification & Architecture (Sprint 1)     :done, req1, 2026-12-13, 1d
    Clean Code Guardrails & 5 SE Docs (PR #1)           :done, req2, 2026-12-13, 2d

    section Sprint 1: x402 & Reflector
    Monorepo & @tingi402/middleware x402 Gate           :done, s1a, 2026-12-13, 1d
    Reflector SEP-40 Oracle & Next.js Playground Tab 1  :done, s1b, 2026-12-14, 1d
    Sprint 1 Live Testnet Verification & Refactor       :done, s1c, 2026-12-14, 1d

    section Sprint 2: SLA Escrow & Cavos
    Trustless Work SLA Escrow Gate & Tab 2 (Day 3)      :done, s2a, 2026-12-15, 1d
    Cavos Embedded Wallet & Freighter Fallback (Day 4)  :done, s2b, 2026-12-16, 1d
    Sprint 2 SLA Unit Tests & Testnet Dispute Proof     :done, s2c, 2026-12-16, 1d

    section Sprint 3: Gaian Cash-Out & CLI
    Gaian v2 API, 6-Point XDR Verifier & 15+ Tests      :s3a, 2026-12-17, 1d
    @tingi402/cli (init, status, call, cashout)         :s3b, 2026-12-17, 1d
    Hardening, CI Gate & Vercel Production Deploy       :s3c, 2026-12-18, 1d

    section Sprint 4: SQA, Docs & Demo
    Full SQA Audit & Incognito Live URL Verification    :s4a, 2026-12-19, 1d
    Executive README.md & 2.5-Min Demo Video Capture    :s4b, 2026-12-19, 1d
    Final QA Buffer & Hackathon Portal Submission       :milestone, s4c, 2026-12-20, 1d
```

---

## 2. 1-to-1 Aligned 4-Sprint Execution Plan

| Sprint                  | Dates                 | Git Branch                                                   | SDLC Phases Covered                                                               | Concrete Deliverables & WBS Mapping                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Mandatory Exit Gate (Definition of Done)                                                                                                                                                                                                                                                                                                                  |           Status            |
| :---------------------- | :-------------------- | :----------------------------------------------------------- | :-------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------: |
| **Sprint 1** (Days 1–2) | Dec 13 – Dec 14, 2026 | `main` (checkpoint) + `chore/clean-code-and-se-docs` (PR #1) | Requirements Analysis, System Design, UI/UX, Development, Testing, Documentation  | - **WBS 1.1:** `pnpm` monorepo, `.gitignore` secret protection, `setup-testnet.ts`, ESLint/Prettier guardrails, GitHub Actions CI, PR template, 5 SE docs in `/docs/`.<br>- **WBS 1.2.1–1.2.2:** `@tingi402/middleware` (`types.ts`, `x402-adapter.ts`, `x402-client.ts`, `x402-flows.ts`, `x402-gate.ts`, `next.ts`, `express.ts`, `reflector.ts`).<br>- **WBS 1.4.1–1.4.2:** `apps/playground` Next.js 15 shell, `WalletBar.tsx`, `CodeSnippetPanel.tsx`, `InstantX402Tab.tsx` + `components/x402/*`, `/api/demo/receipt-ocr`, `/api/demo/x402-pay`, `/api/oracle/xlm-usd`, `/api/wallet/status`.                                                                                                                                                 | - `pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build` exit `0`.<br>- Live Stellar Testnet `x402` settlement verified with `0 XLM` buyer gas & clickable Stellar Expert Tx links.<br>- Live Reflector SEP-40 `XLM/USD` readout verified against `CCYOZJCO...`.<br>- PR #1 merged into `main` with CI green.                      |          **Done**           |
| **Sprint 2** (Days 3–4) | Dec 15 – Dec 16, 2026 | `feat/sprint-2-sla-escrow-cavos` (PR #2)                     | System Design (SDK Verify), UI/UX, Development, Integration, Testing              | - Verified live Trustless Work `llms.txt`, `dev.api.trustlesswork.com/docs-json`, `@trustless-work/escrow@3.0.5`, and Cavos `llms-full.txt` + `@cavos/kit@0.6.2`.<br>- **WBS 1.2.3:** `sla-proof.ts`, `trustless-work-client.ts`, `sla-escrow-gate.ts`, `test/sla-hash.test.ts` (9 tests), `scripts/verify-sla-escrow-testnet.ts`.<br>- **WBS 1.4.3:** `/api/demo/async-job`, `/api/demo/sla-escrow`, `lib/sla-escrow-{steps,runner}.ts`, `SlaEscrowTab.tsx` + `components/sla/*` (**Path A `200 OK` -> Release** & **Path B `500 Crash` -> Dispute Refund**).<br>- **WBS 1.4.4:** Upgraded `WalletBar.tsx` + `components/wallet/*` with Cavos `@cavos/kit` 0-XLM embedded wallet, Freighter, Sandbox switcher, and `/api/wallet/{account,faucet}`. | - CI green (`lint`, `format:check`, `typecheck`, `test` 19/19, `build`).<br>- Both Healthy Release (5 live Testnet Tx hashes) AND 500-Crash Dispute Refund (4 live Testnet Tx hashes) verified on Stellar Testnet with Trustless Work Viewer links.<br>- Cavos / Freighter / Sandbox switching integrated cleanly.<br>- PR #2 ready to merge into `main`. | **Code Done / PR #2 Ready** |
| **Sprint 3** (Days 5–6) | Dec 17 – Dec 18, 2026 | `feat/sprint-3-gaian-cashout-cli` (PR #3)                    | Security Design, Development, Integration, Automated Security Testing, Deployment | - Verify live Gaian v2 docs & `@gaian-network/sdk` (`chainId: 148`).<br>- **WBS 1.2.4:** `packages/middleware/src/gaian-verifier.ts` (strict 6-point non-blind-signing Stellar XDR verifier) & `test/gaian-verifier.test.ts` (15+ adversarial tamper tests).<br>- **WBS 1.4.5:** `/api/gaian/{parse-qr,rate,verify-xdr}/route.ts` & `GaianCashoutTab.tsx` (1-click PH test QR, live FX, 6-point green/red audit, 1-char Memo **Tamper Test** button, honest `gaian_kyc_required` + Verified Offline Replay Mode).<br>- **WBS 1.3:** `@tingi402/cli` (`init`, `status`, `call`, `cashout`).<br>- **WBS 1.4.6:** Vercel production deployment of `apps/playground`.                                                                                   | - CI green with 25+ total Vitest tests passing (including >= 15 Gaian XDR security tests).<br>- CLI commands verified against live Testnet / Reflector / Gaian endpoints.<br>- Live Vercel production URL responds cleanly across all 3 tabs.<br>- PR #3 merged into `main`.                                                                              |           Planned           |
| **Sprint 4** (Days 7–8) | Dec 19 – Dec 20, 2026 | `chore/sprint-4-sqa-release` (PR #4)                         | Final SQA Verification, Documentation, Presentation & Submission                  | - **WBS 1.5.1–1.5.2:** Full incognito QA walkthrough on live Vercel URL; verify every Stellar Expert Tx link, zero console errors, zero broken links, zero leaked secrets.<br>- **WBS 1.5.3:** Executive judge-ready `README.md` (Mermaid architecture diagram, 5-line quickstart, Stellar tools table, recorded live Testnet Tx proofs, 2-minute local setup, CLI walkthrough).<br>- **WBS 1.5.4:** Record 2.5–3 min YouTube demo video; finalize Build Your Bridge hackathon portal & Stellar Passport submission before Dec 20 deadline.                                                                                                                                                                                                         | - Final CI green on `main` (`v1.0.0`).<br>- All 5 `/docs/` artifacts updated to 100% Done status.<br>- Public GitHub repo, live Vercel URL, and YouTube demo link submitted and verified.                                                                                                                                                                 |           Planned           |

---

## 3. Git Branching & Merge Cadence

```mermaid
flowchart LR
    M0["main: Sprint 1 Checkpoint"] --> B1["chore/clean-code-and-se-docs"]
    B1 -->|"PR #1 + CI Green"| M1["main: v0.1.1"]
    M1 --> B2["feat/sprint-2-sla-escrow-cavos"]
    B2 -->|"PR #2 + CI Green"| M2["main: v0.2.0"]
    M2 --> B3["feat/sprint-3-gaian-cashout-cli"]
    B3 -->|"PR #3 + CI Green"| M3["main: v0.3.0"]
    M3 --> B4["chore/sprint-4-sqa-release"]
    B4 -->|"PR #4 + CI Green"| M4["main: v1.0.0 Submission"]
```

- **Hard Branch Policy:** Starting after the Sprint 1 checkpoint commit on `main`, zero direct commits are pushed to `main`. Every sprint merges exclusively via Pull Request after GitHub Actions CI (`lint`, `format:check`, `typecheck`, `test`, `build`) passes.
