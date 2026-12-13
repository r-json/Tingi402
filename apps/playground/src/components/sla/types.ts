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
