import { describe, expect, it, vi } from "vitest";
import { withTingi402 } from "../src/next.js";
import {
  buildMilestoneEvidence,
  canonicalizeJson,
  computeCanonicalSha256,
  evaluateSlaOutcome,
  trustlessWorkViewerUrl,
  verifyCanonicalSha256,
} from "../src/sla-proof.js";
import { SLA_ESCROW_ID_HEADER } from "../src/sla-escrow-gate.js";
import { createTrustlessWorkClient } from "../src/trustless-work-client.js";

const VALID_PAY_TO = "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5";
const VALID_ESCROW_ID = "CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA";

describe("SLA canonical SHA-256 hashing & verification (TC-11)", () => {
  it("canonicalizes nested JSON objects regardless of key insertion order", () => {
    const a = { z: 1, nested: { b: "two", a: "one" }, arr: [{ d: 4, c: 3 }] };
    const b = { arr: [{ c: 3, d: 4 }], nested: { a: "one", b: "two" }, z: 1 };

    expect(canonicalizeJson(a)).toBe(canonicalizeJson(b));
    expect(computeCanonicalSha256(a)).toBe(computeCanonicalSha256(b));
    expect(computeCanonicalSha256(a)).toMatch(/^[a-f0-9]{64}$/);
  });

  it("verifies valid payload hashes and rejects 1-byte tampered payloads", () => {
    const original = { batchId: "PH-2026-01", totalPhp: 1240.5, status: "ok" };
    const digest = computeCanonicalSha256(original);

    expect(verifyCanonicalSha256(original, digest)).toBe(true);
    expect(verifyCanonicalSha256({ ...original, totalPhp: 1240.51 }, digest)).toBe(false);
    expect(verifyCanonicalSha256(original, "not-a-hash")).toBe(false);
  });

  it("formats milestone evidence strings and Trustless Work Escrow Viewer URLs", () => {
    const digest = computeCanonicalSha256({ ok: true });
    expect(buildMilestoneEvidence({ outputSha256: digest, elapsedMs: 312, httpStatus: 200 })).toBe(
      `sha256:${digest}|ms:312|http:200`
    );
    expect(trustlessWorkViewerUrl(VALID_ESCROW_ID)).toBe(
      `https://viewer.trustlesswork.com/${VALID_ESCROW_ID}`
    );
  });
});

describe("SLA outcome evaluation rules (TC-11)", () => {
  const validHash = computeCanonicalSha256({ ok: true });

  it("marks healthy 200 OK within slaTimeoutMs as fulfilled and not dispute-eligible", () => {
    const result = evaluateSlaOutcome({
      startedAtMs: 1_000,
      completedAtMs: 2_500,
      slaTimeoutMs: 15_000,
      httpStatus: 200,
      outputSha256: validHash,
    });
    expect(result.status).toBe("fulfilled");
    expect(result.fulfilled).toBe(true);
    expect(result.disputeEligible).toBe(false);
    expect(result.elapsedMs).toBe(1_500);
  });

  it("flags breached_timeout when execution exceeds slaTimeoutMs", () => {
    const result = evaluateSlaOutcome({
      startedAtMs: 1_000,
      completedAtMs: 17_000,
      slaTimeoutMs: 15_000,
      httpStatus: 200,
      outputSha256: validHash,
    });
    expect(result.status).toBe("breached_timeout");
    expect(result.fulfilled).toBe(false);
    expect(result.disputeEligible).toBe(true);
  });

  it("flags breached_error on HTTP 500 responses and breached_missing_proof without SHA-256", () => {
    const errRes = evaluateSlaOutcome({
      startedAtMs: 1_000,
      completedAtMs: 1_400,
      slaTimeoutMs: 15_000,
      httpStatus: 500,
      outputSha256: null,
    });
    expect(errRes.status).toBe("breached_error");
    expect(errRes.disputeEligible).toBe(true);

    const noProofRes = evaluateSlaOutcome({
      startedAtMs: 1_000,
      completedAtMs: 1_400,
      slaTimeoutMs: 15_000,
      httpStatus: 200,
      outputSha256: "short-invalid",
    });
    expect(noProofRes.status).toBe("breached_missing_proof");
    expect(noProofRes.disputeEligible).toBe(true);
  });
});

describe("withTingi402 in mode: 'sla-escrow' (FR-06, FR-07, TC-11)", () => {
  it("returns HTTP 402 escrow_required when X-Tingi402-Escrow-Id is missing or underfunded", async () => {
    const checkEscrowBalance = vi.fn(async () => 0.25);
    const POST = withTingi402(
      {
        mode: "sla-escrow",
        priceUsd: "1.00",
        payTo: VALID_PAY_TO,
        network: "stellar:testnet",
        slaTimeoutMs: 5_000,
      },
      async () => Response.json({ ok: true }),
      { checkEscrowBalance }
    );

    const noHeader = await POST(
      new Request("https://tingi402.local/api/demo/async-job", { method: "POST" })
    );
    expect(noHeader.status).toBe(402);

    const underfunded = await POST(
      new Request("https://tingi402.local/api/demo/async-job", {
        method: "POST",
        headers: { [SLA_ESCROW_ID_HEADER]: VALID_ESCROW_ID },
      })
    );
    expect(underfunded.status).toBe(402);
    expect(checkEscrowBalance).toHaveBeenCalledWith(VALID_ESCROW_ID);
  });

  it("stamps SHA-256 canonical output proof and fulfilled headers on healthy 200 OK", async () => {
    const payload = { ok: true, batchId: "BIR-2026", documentsProcessed: 5 };
    const POST = withTingi402(
      {
        mode: "sla-escrow",
        priceUsd: "1.00",
        payTo: VALID_PAY_TO,
        network: "stellar:testnet",
        slaTimeoutMs: 5_000,
      },
      async (_req, ctx) => {
        expect(ctx.payment.mode).toBe("sla-escrow");
        expect(ctx.payment.escrowContractId).toBe(VALID_ESCROW_ID);
        return Response.json(payload);
      },
      { checkEscrowBalance: async () => 1.0 }
    );

    const res = await POST(
      new Request("https://tingi402.local/api/demo/async-job", {
        method: "POST",
        headers: { [SLA_ESCROW_ID_HEADER]: VALID_ESCROW_ID },
      })
    );

    expect(res.status).toBe(200);
    expect(res.headers.get("X-Tingi402-Sla-Status")).toBe("fulfilled");
    expect(res.headers.get("X-Tingi402-Dispute-Eligible")).toBe("false");
    expect(res.headers.get("X-Tingi402-Output-Sha256")).toBe(computeCanonicalSha256(payload));
  });

  it("marks dispute-eligible on simulated HTTP 500 crash and returns 504 on SLA timeout breach", async () => {
    const crashRoute = withTingi402(
      {
        mode: "sla-escrow",
        priceUsd: "1.00",
        payTo: VALID_PAY_TO,
        network: "stellar:testnet",
        slaTimeoutMs: 5_000,
      },
      async () => Response.json({ error: "ocr_worker_crashed" }, { status: 500 }),
      { checkEscrowBalance: async () => 1.0 }
    );

    const crashed = await crashRoute(
      new Request("https://tingi402.local/api/demo/async-job", {
        method: "POST",
        headers: { [SLA_ESCROW_ID_HEADER]: VALID_ESCROW_ID },
      })
    );
    expect(crashed.status).toBe(500);
    expect(crashed.headers.get("X-Tingi402-Sla-Status")).toBe("breached_error");
    expect(crashed.headers.get("X-Tingi402-Dispute-Eligible")).toBe("true");

    const slowRoute = withTingi402(
      {
        mode: "sla-escrow",
        priceUsd: "1.00",
        payTo: VALID_PAY_TO,
        network: "stellar:testnet",
        slaTimeoutMs: 40,
      },
      async () => {
        await new Promise((resolve) => setTimeout(resolve, 120));
        return Response.json({ ok: true });
      },
      { checkEscrowBalance: async () => 1.0 }
    );

    const timedOut = await slowRoute(
      new Request("https://tingi402.local/api/demo/async-job", {
        method: "POST",
        headers: { [SLA_ESCROW_ID_HEADER]: VALID_ESCROW_ID },
      })
    );
    expect(timedOut.status).toBe(504);
    expect(timedOut.headers.get("X-Tingi402-Sla-Status")).toBe("breached_timeout");
    expect(timedOut.headers.get("X-Tingi402-Dispute-Eligible")).toBe("true");
  });

  it("serializes single escrow address using addresses[] for Trustless Work NestJS validation", async () => {
    let seenUrl = "";
    const mockFetch = vi.fn(async (input: RequestInfo | URL) => {
      seenUrl = String(input);
      return Response.json([{ address: VALID_ESCROW_ID, balance: 1 }]);
    });
    const client = createTrustlessWorkClient({
      apiKey: "test-key",
      fetchImpl: mockFetch as unknown as typeof fetch,
    });
    const balances = await client.getEscrowBalances([VALID_ESCROW_ID]);
    expect(seenUrl).toContain(`addresses%5B%5D=${VALID_ESCROW_ID}`);
    expect(balances[0]?.balance).toBe(1);
  });
});
