import { scValToNative } from "@stellar/stellar-sdk";
import { describe, expect, it } from "vitest";
import {
  anchorSlaOutcome,
  encodeOutcomeScVal,
  encodeRecordOutcomeInputScVal,
  formatReliabilityPercent,
  getProviderReliability,
  normalizeResponseHashHex,
  normalizeSlaJobId,
  parseProviderStats,
} from "../src/sla-registry.js";

const PROVIDER = "GBPLBGLHRDLWGA4XXIQOHCQXP23EN4IPJBCOTZ7KRDJXM5Y7YKPIL3SG";
const CALLER = "GCZOH4272RVN6FBQXJXSG7R6BIHRGHLZQRL7WQCK6FPPTTZABHKW63AI";
const ESCROW = "CALVWHKBNQJTZNGIVE2YQNRREKTR54BRK6DH4WW3B4DOJE3SO4OHAYUC";
const CONTRACT = "CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA";

describe("TingiSlaRegistry ScVal codec & formatting (FR-13)", () => {
  it("normalizes job IDs to valid <=32 char Soroban symbols", () => {
    expect(normalizeSlaJobId("PH-BIR-Q4-Receipts-Batch-1234567890")).toBe(
      "PH_BIR_Q4_Receipts_Batch_1234567"
    );
    expect(normalizeSlaJobId("  !!ok!!  ")).toBe("ok");
  });

  it("encodes Outcome and RecordOutcomeInput in sorted Soroban ScMap key order", () => {
    expect(scValToNative(encodeOutcomeScVal("Released"))).toEqual(["Released"]);
    expect(scValToNative(encodeOutcomeScVal("Refunded"))).toEqual(["Refunded"]);

    const hashHex = "ab".repeat(32);
    const scVal = encodeRecordOutcomeInputScVal({
      jobId: "sla_job_01",
      provider: PROVIDER,
      caller: CALLER,
      escrowId: ESCROW,
      responseHashHex: hashHex,
      outcome: "Released",
      amountStroops: 10_000_000n,
    });
    const decoded = scValToNative(scVal) as Record<string, unknown>;
    expect(Object.keys(decoded)).toEqual([
      "amount_stroops",
      "caller",
      "escrow_id",
      "job_id",
      "outcome",
      "provider",
      "response_hash",
    ]);
    expect(decoded.amount_stroops).toBe(10_000_000n);
    expect(decoded.outcome).toEqual(["Released"]);
  });

  it("formats reliability basis points and parses on-chain ProviderStats", () => {
    expect(formatReliabilityPercent(10_000)).toBe("100.0%");
    expect(formatReliabilityPercent(5_000)).toBe("50.0%");
    expect(formatReliabilityPercent(8_750)).toBe("87.5%");

    const parsed = parseProviderStats(
      {
        provider: PROVIDER,
        released_count: 3,
        refunded_count: 1,
        total_volume_stroops: 40_000_000n,
        reliability_bps: 7_500,
      },
      { provider: PROVIDER, contractId: CONTRACT, network: "stellar:testnet" }
    );
    expect(parsed.totalJobs).toBe(4);
    expect(parsed.totalVolumeUsdc).toBe("4.00");
    expect(parsed.reliabilityPercent).toBe("75.0%");
    expect(parsed.contractExplorerUrl).toContain(CONTRACT);
  });

  it("gracefully degrades when SLA registry contract env var is unset", async () => {
    const prevPub = process.env.NEXT_PUBLIC_SLA_REGISTRY_CONTRACT_ID;
    const prevPriv = process.env.SLA_REGISTRY_CONTRACT_ID;
    delete process.env.NEXT_PUBLIC_SLA_REGISTRY_CONTRACT_ID;
    delete process.env.SLA_REGISTRY_CONTRACT_ID;
    try {
      const stats = await getProviderReliability(PROVIDER);
      expect(stats.configured).toBe(false);
      expect(stats.reliabilityBps).toBe(0);

      const anchored = await anchorSlaOutcome({
        jobId: "sla_test",
        provider: PROVIDER,
        caller: CALLER,
        escrowId: ESCROW,
        outcome: "Refunded",
        amountStroops: 10_000_000n,
      });
      expect(anchored.anchored).toBe(false);
      expect(anchored.responseHashHex).toMatch(/^[a-f0-9]{64}$/);
      expect(normalizeResponseHashHex("short", { a: 1 })).toMatch(/^[a-f0-9]{64}$/);
    } finally {
      if (prevPub !== undefined) process.env.NEXT_PUBLIC_SLA_REGISTRY_CONTRACT_ID = prevPub;
      if (prevPriv !== undefined) process.env.SLA_REGISTRY_CONTRACT_ID = prevPriv;
    }
  });
});
