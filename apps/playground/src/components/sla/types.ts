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

export const STEP_LABELS: Record<string, { title: string; signer: string }> = {
  deploy: { title: "1. Deploy Single-Release Escrow", signer: "Caller (Approver)" },
  fund: { title: "2. Lock $1.00 USDC in Soroban Escrow", signer: "Caller (Approver)" },
  "change-milestone-status": {
    title: "3. Stamp SHA-256 Output Proof on Milestone",
    signer: "Service Provider",
  },
  "approve-milestone": { title: "4. Approve Verified Milestone", signer: "Caller (Approver)" },
  "release-funds": {
    title: "5. Release $1.00 USDC to API Provider",
    signer: "Caller (Release Signer)",
  },
  "start-dispute": { title: "3. Open SLA Breach Dispute", signer: "Caller (Approver)" },
  "resolve-dispute": {
    title: "4. Resolve Dispute → Refund $1.00 USDC",
    signer: "Arbiter (Dispute Resolver)",
  },
};
