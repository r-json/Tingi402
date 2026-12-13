export type SlaDemoOutcome = "healthy" | "crash";

export interface EscrowStepTrace {
  step: string;
  status: "SUCCESS" | "FAILED";
  txHash: string;
  explorerUrl: string;
  contractId?: string;
  message: string;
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
  signer: string;
  tone?: "emerald" | "rose";
}

export const STEP_LABELS: Record<
  string,
  { title: string; signer: string; tone?: "emerald" | "rose" }
> = {
  deploy: { title: "Deploy Escrow", signer: "Buyer (Approver)" },
  fund: { title: "Fund $1.00 USDC", signer: "Buyer (Approver)" },
  "change-milestone-status": {
    title: "Job Execution & SHA-256 Proof",
    signer: "API Provider",
  },
  "approve-milestone": { title: "Approve Verified Milestone", signer: "Buyer (Approver)" },
  "release-funds": {
    title: "Release $1.00 to API Provider",
    signer: "Buyer (Release Signer)",
    tone: "emerald",
  },
  "start-dispute": {
    title: "SLA Breach Detected — Start Dispute",
    signer: "Buyer (Approver)",
    tone: "rose",
  },
  "resolve-dispute": {
    title: "Dispute Resolved — Refund $1.00 to Buyer",
    signer: "Arbiter (Dispute Resolver)",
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
  ],
  crash: [
    { step: "deploy", ...STEP_LABELS.deploy! },
    { step: "fund", ...STEP_LABELS.fund! },
    { step: "start-dispute", ...STEP_LABELS["start-dispute"]! },
    { step: "resolve-dispute", ...STEP_LABELS["resolve-dispute"]! },
  ],
};
