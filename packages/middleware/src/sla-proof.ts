import crypto from "node:crypto";
import { TRUSTLESS_WORK_VIEWER_BASE } from "./types.js";

export type SlaOutcomeStatus =
  "fulfilled" | "breached_timeout" | "breached_error" | "breached_missing_proof";

export interface SlaEvaluationInput {
  startedAtMs: number;
  completedAtMs: number;
  slaTimeoutMs: number;
  httpStatus: number;
  outputSha256?: string | null;
}

export interface SlaEvaluationResult {
  status: SlaOutcomeStatus;
  fulfilled: boolean;
  disputeEligible: boolean;
  elapsedMs: number;
  slaTimeoutMs: number;
  reason: string;
}

function sortJsonValue(value: unknown): unknown {
  if (value === null || typeof value !== "object") {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(sortJsonValue);
  }
  const sorted: Record<string, unknown> = {};
  const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) =>
    a.localeCompare(b)
  );
  for (const [key, entryVal] of entries) {
    if (entryVal !== undefined) {
      sorted[key] = sortJsonValue(entryVal);
    }
  }
  return sorted;
}

/**
 * Produces a deterministic key-sorted JSON string so identical payloads hash identically.
 */
export function canonicalizeJson(value: unknown): string {
  return JSON.stringify(sortJsonValue(value));
}

/**
 * Computes a lowercase 64-character SHA-256 hex digest of a canonicalized payload.
 */
export function computeCanonicalSha256(payload: unknown): string {
  const canonical = typeof payload === "string" ? payload : canonicalizeJson(payload);
  return crypto.createHash("sha256").update(canonical, "utf8").digest("hex");
}

/**
 * Timing-safe SHA-256 verification for SLA milestone proof validation.
 */
export function verifyCanonicalSha256(payload: unknown, expectedHex: string): boolean {
  const actualHex = computeCanonicalSha256(payload);
  const actualBuf = Buffer.from(actualHex, "utf8");
  const expectedBuf = Buffer.from(expectedHex.trim().toLowerCase(), "utf8");
  if (actualBuf.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

/**
 * Evaluates whether an async API execution satisfied its SLA contract or triggered a refund dispute.
 */
export function evaluateSlaOutcome(input: SlaEvaluationInput): SlaEvaluationResult {
  const elapsedMs = Math.max(0, input.completedAtMs - input.startedAtMs);
  const base = { elapsedMs, slaTimeoutMs: input.slaTimeoutMs };

  if (elapsedMs > input.slaTimeoutMs) {
    return {
      ...base,
      status: "breached_timeout",
      fulfilled: false,
      disputeEligible: true,
      reason: `SLA timeout exceeded (${elapsedMs}ms > ${input.slaTimeoutMs}ms).`,
    };
  }
  if (input.httpStatus < 200 || input.httpStatus >= 300) {
    return {
      ...base,
      status: "breached_error",
      fulfilled: false,
      disputeEligible: true,
      reason: `API endpoint returned non-2xx status HTTP ${input.httpStatus}.`,
    };
  }
  if (!input.outputSha256 || !/^[a-f0-9]{64}$/i.test(input.outputSha256)) {
    return {
      ...base,
      status: "breached_missing_proof",
      fulfilled: false,
      disputeEligible: true,
      reason: "Response lacked a valid 64-hex SHA-256 canonical output proof.",
    };
  }
  return {
    ...base,
    status: "fulfilled",
    fulfilled: true,
    disputeEligible: false,
    reason: `Valid SHA-256 output proof delivered within SLA (${elapsedMs}ms <= ${input.slaTimeoutMs}ms).`,
  };
}

/**
 * Formats a compact, auditable milestone evidence string stored on-chain in Trustless Work.
 */
export function buildMilestoneEvidence(params: {
  outputSha256: string;
  elapsedMs: number;
  httpStatus: number;
}): string {
  return `sha256:${params.outputSha256}|ms:${params.elapsedMs}|http:${params.httpStatus}`;
}

/**
 * Returns the public Trustless Work Escrow Viewer link for any Soroban escrow contract ID.
 */
export function trustlessWorkViewerUrl(contractId: string): string {
  return `${TRUSTLESS_WORK_VIEWER_BASE}/${contractId}`;
}
