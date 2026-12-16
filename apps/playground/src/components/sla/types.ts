export type SlaDemoOutcome = "healthy" | "crash";

export interface EscrowStepTrace {
  step: string;
  status: "SUCCESS" | "FAILED";
  txHash: string;
  explorerUrl: string;
  contractId?: string;
  message: string;
}

export interface ProviderReliabilityUiStats {
  configured: boolean;
  provider: string;
  contractId: string | null;
  contractExplorerUrl: string | null;
  network: string;
  releasedCount: number;
  refundedCount: number;
  totalJobs: number;
  totalVolumeStroops: string;
  totalVolumeUsdc: string;
  reliabilityBps: number;
  reliabilityPercent: string;
}

export interface SlaRegistryAttestationUi {
  anchored: boolean;
  reason?: string;
  jobId: string;
  outcome: "Released" | "Refunded";
  responseHashHex: string;
  contractId: string | null;
  contractExplorerUrl: string | null;
  txHash: string | null;
  explorerUrl: string | null;
  stats: ProviderReliabilityUiStats | null;
}

export interface SlaEscrowDemoResponse {
  ok: boolean;
  outcome: SlaDemoOutcome;
  elapsedMs: number;
  contractId: string;
  escrowViewerUrl: string;
  amountUsd: number;
  apiResult: {
    httpStatus: number;
    slaStatus: string;
    elapsedMs: number;
    outputSha256: string | null;
    disputeEligible: boolean;
    body: unknown;
  };
  steps: EscrowStepTrace[];
  registryAttestation?: SlaRegistryAttestationUi;
  balances: {
    callerBefore: { usdcBalance: string | null; xlmBalance: string } | null;
    callerAfter: { usdcBalance: string | null; xlmBalance: string } | null;
    providerBefore: { usdcBalance: string | null } | null;
    providerAfter: { usdcBalance: string | null } | null;
  };
  message?: string;
}

export interface EscrowStepMeta {
  step: string;
  title: string;
  detail: string;
  tone?: "emerald" | "rose";
}

export const STEP_LABELS: Record<
  string,
  { title: string; detail: string; tone?: "emerald" | "rose" }
> = {
  deploy: {
    title: "Created Safe Escrow Vault",
    detail: "Customer opened a dedicated $1.00 protection vault for this job.",
  },
  fund: {
    title: "Locked $1.00 Into Vault",
    detail: "Payment is safely held—neither side can run away with it mid-job.",
  },
  "change-milestone-status": {
    title: "Your API Delivered the Result",
    detail: "Server returned 200 OK with a verifiable delivery fingerprint.",
  },
  "approve-milestone": {
    title: "Customer Verified the Output",
    detail: "Delivered batch passed verification and cleared for payout.",
  },
  "release-funds": {
    title: "Paid +$1.00 to Your Earnings",
    detail: "Vault released $1.00 USDC straight to your developer balance.",
    tone: "emerald",
  },
  "start-dispute": {
    title: "Server Crash Detected (500 Error)",
    detail: "Your API failed mid-job—Tingi402 flagged the vault automatically.",
    tone: "rose",
  },
  "resolve-dispute": {
    title: "Refunded $1.00 Back to Customer",
    detail: "Vault returned the full $1.00 USDC safely back to the customer.",
    tone: "emerald",
  },
  "anchor-sla-registry": {
    title: "Anchored On-Chain SLA Proof (TingiSlaRegistry)",
    detail: "Recorded immutable response hash & updated provider reliability on Soroban.",
    tone: "emerald",
  },
};

export const PREVIEW_STEPS: Record<SlaDemoOutcome, readonly EscrowStepMeta[]> = {
  healthy: [
    { step: "deploy", ...STEP_LABELS.deploy! },
    { step: "fund", ...STEP_LABELS.fund! },
    { step: "change-milestone-status", ...STEP_LABELS["change-milestone-status"]! },
    { step: "approve-milestone", ...STEP_LABELS["approve-milestone"]! },
    { step: "release-funds", ...STEP_LABELS["release-funds"]! },
    { step: "anchor-sla-registry", ...STEP_LABELS["anchor-sla-registry"]! },
  ],
  crash: [
    { step: "deploy", ...STEP_LABELS.deploy! },
    { step: "fund", ...STEP_LABELS.fund! },
    { step: "start-dispute", ...STEP_LABELS["start-dispute"]! },
    { step: "resolve-dispute", ...STEP_LABELS["resolve-dispute"]! },
    { step: "anchor-sla-registry", ...STEP_LABELS["anchor-sla-registry"]! },
  ],
};
