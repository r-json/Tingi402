import { Address, nativeToScVal, xdr } from "@stellar/stellar-sdk";
import { computeCanonicalSha256 } from "./sla-proof.js";
import { stellarExpertContractUrl, type Tingi402Network } from "./types.js";

export type SlaRegistryOutcome = "Released" | "Refunded";

export interface SlaRegistryRecord {
  jobId: string;
  provider: string;
  caller: string;
  escrowId: string;
  responseHashHex: string;
  outcome: SlaRegistryOutcome;
  amountStroops: string;
  ledgerTs: number;
}

export interface ProviderReliabilityStats {
  configured: boolean;
  provider: string;
  contractId: string | null;
  contractExplorerUrl: string | null;
  network: Tingi402Network;
  releasedCount: number;
  refundedCount: number;
  totalJobs: number;
  totalVolumeStroops: string;
  totalVolumeUsdc: string;
  reliabilityBps: number;
  reliabilityPercent: string;
}

export function normalizeSlaJobId(raw: string): string {
  const cleaned = raw.replace(/[^A-Za-z0-9_]/g, "_").replace(/_+/g, "_");
  const trimmed = cleaned.replace(/^_+|_+$/g, "");
  const candidate = trimmed.length > 0 ? trimmed : `sla_${Date.now().toString(36)}`;
  return candidate.slice(0, 32);
}

export function formatReliabilityPercent(bps: number): string {
  const clamped = Math.max(0, Math.min(10_000, Math.round(bps)));
  return `${(clamped / 100).toFixed(1)}%`;
}

export function normalizeResponseHashHex(
  hashHex: string | null | undefined,
  seed: unknown
): string {
  const candidate = hashHex?.trim().toLowerCase() ?? "";
  if (/^[a-f0-9]{64}$/.test(candidate)) return candidate;
  return computeCanonicalSha256(seed);
}

export function encodeOutcomeScVal(outcome: SlaRegistryOutcome): xdr.ScVal {
  return xdr.ScVal.scvVec([xdr.ScVal.scvSymbol(outcome)]);
}

export function encodeRecordOutcomeInputScVal(input: {
  jobId: string;
  provider: string;
  caller: string;
  escrowId: string;
  responseHashHex: string;
  outcome: SlaRegistryOutcome;
  amountStroops: bigint;
}): xdr.ScVal {
  const hashBytes = Buffer.from(input.responseHashHex, "hex");
  if (hashBytes.length !== 32) {
    throw new Error(`responseHashHex must decode to 32 bytes (got ${hashBytes.length})`);
  }
  const entry = (key: string, val: xdr.ScVal) =>
    new xdr.ScMapEntry({ key: xdr.ScVal.scvSymbol(key), val });
  return xdr.ScVal.scvMap([
    entry("amount_stroops", nativeToScVal(input.amountStroops, { type: "i128" })),
    entry("caller", new Address(input.caller).toScVal()),
    entry("escrow_id", xdr.ScVal.scvString(input.escrowId)),
    entry("job_id", xdr.ScVal.scvSymbol(input.jobId)),
    entry("outcome", encodeOutcomeScVal(input.outcome)),
    entry("provider", new Address(input.provider).toScVal()),
    entry("response_hash", xdr.ScVal.scvBytes(hashBytes)),
  ]);
}

export function emptyProviderStats(
  provider: string,
  network: Tingi402Network,
  contractId: string | null
): ProviderReliabilityStats {
  return {
    configured: Boolean(contractId),
    provider,
    contractId,
    contractExplorerUrl: contractId ? stellarExpertContractUrl(contractId, network) : null,
    network,
    releasedCount: 0,
    refundedCount: 0,
    totalJobs: 0,
    totalVolumeStroops: "0",
    totalVolumeUsdc: "0.00",
    reliabilityBps: 0,
    reliabilityPercent: "0.0%",
  };
}

export function parseProviderStats(
  raw: Record<string, unknown>,
  meta: { provider: string; contractId: string; network: Tingi402Network }
): ProviderReliabilityStats {
  const releasedCount = Number(raw.released_count ?? 0);
  const refundedCount = Number(raw.refunded_count ?? 0);
  const totalVolumeStroops = BigInt((raw.total_volume_stroops as bigint | number | string) ?? 0);
  const reliabilityBps = Number(raw.reliability_bps ?? 0);

  return {
    configured: true,
    provider: typeof raw.provider === "string" ? raw.provider : meta.provider,
    contractId: meta.contractId,
    contractExplorerUrl: stellarExpertContractUrl(meta.contractId, meta.network),
    network: meta.network,
    releasedCount,
    refundedCount,
    totalJobs: releasedCount + refundedCount,
    totalVolumeStroops: totalVolumeStroops.toString(),
    totalVolumeUsdc: (Number(totalVolumeStroops) / 10_000_000).toFixed(2),
    reliabilityBps,
    reliabilityPercent: formatReliabilityPercent(reliabilityBps),
  };
}

function toStringField(value: unknown): string {
  return value === undefined || value === null ? "" : String(value);
}

function toBigIntField(value: unknown): bigint {
  if (typeof value === "bigint" || typeof value === "number" || typeof value === "string") {
    return BigInt(value);
  }
  return 0n;
}

function toHexHashField(value: unknown): string {
  if (value instanceof Uint8Array) return Buffer.from(value).toString("hex");
  return toStringField(value);
}

export function buildUnanchoredSlaResult(input: {
  reason: string;
  jobId: string;
  outcome: SlaRegistryOutcome;
  responseHashHex: string;
  contractId: string | null;
  network: Tingi402Network;
}) {
  return {
    anchored: false,
    reason: input.reason,
    jobId: input.jobId,
    outcome: input.outcome,
    responseHashHex: input.responseHashHex,
    contractId: input.contractId,
    contractExplorerUrl: input.contractId
      ? stellarExpertContractUrl(input.contractId, input.network)
      : null,
    txHash: null,
    explorerUrl: null,
    stats: null,
  };
}

export function parseRawSlaRecord(raw: Record<string, unknown>): SlaRegistryRecord {
  const rawOutcome = Array.isArray(raw.outcome) ? raw.outcome[0] : raw.outcome;
  const outcome: SlaRegistryOutcome = rawOutcome === "Refunded" ? "Refunded" : "Released";
  return {
    jobId: toStringField(raw.job_id),
    provider: toStringField(raw.provider),
    caller: toStringField(raw.caller),
    escrowId: toStringField(raw.escrow_id),
    responseHashHex: toHexHashField(raw.response_hash),
    outcome,
    amountStroops: toBigIntField(raw.amount_stroops).toString(),
    ledgerTs: Number(toBigIntField(raw.ledger_ts)),
  };
}
