import {
  buildMilestoneEvidence,
  SLA_CALLER_HEADER,
  SLA_ESCROW_ID_HEADER,
  STELLAR_PUBNET_USDC_ISSUER,
  STELLAR_TESTNET_USDC_ISSUER,
  type SignedEscrowStepResult,
  type TrustlessWorkApiClient,
} from "@tingi402/middleware";
import { POST as asyncJobPost } from "@/app/api/demo/async-job/route";

export interface SlaRuntimeConfig {
  apiUrl: string;
  apiKey: string;
  payTo: string;
  callerSecret: string;
  callerAddress: string;
  arbiterSecret: string;
  arbiterAddress: string;
  providerSignerSecret: string;
  providerSignerAddress: string;
  network: "stellar:testnet" | "stellar:pubnet";
}

export interface ApiExecutionSummary {
  httpStatus: number;
  slaStatus: string;
  elapsedMs: number;
  outputSha256: string | null;
  disputeEligible: boolean;
  body: unknown;
}

function requireUnsignedXdr(label: string, unsigned?: string): string {
  if (!unsigned) throw new Error(`Trustless Work ${label} did not return unsignedTransaction XDR`);
  return unsigned;
}

async function deploySingleEscrow(params: {
  client: TrustlessWorkApiClient;
  cfg: SlaRuntimeConfig;
  batchName: string;
  amountUsd: number;
}): Promise<SignedEscrowStepResult> {
  const { client, cfg, batchName, amountUsd } = params;
  const res = await client.deploySingleRelease({
    signer: cfg.callerAddress,
    engagementId: `tingi402-sla-${Date.now()}`,
    title: `Tingi402 SLA — ${batchName}`,
    description: "Programmable API SLA escrow: releases on SHA-256 proof or refunds on HTTP 500.",
    roles: {
      approver: cfg.callerAddress,
      serviceProvider: cfg.providerSignerAddress,
      platformAddress: cfg.payTo,
      releaseSigner: cfg.callerAddress,
      disputeResolver: cfg.arbiterAddress,
      receiver: cfg.payTo,
    },
    amount: amountUsd,
    platformFee: 0,
    milestones: [{ description: `Deliver ${batchName} JSON + SHA-256 proof within 15s SLA` }],
    trustline: {
      symbol: "USDC",
      address:
        cfg.network === "stellar:pubnet" ? STELLAR_PUBNET_USDC_ISSUER : STELLAR_TESTNET_USDC_ISSUER,
    },
  });
  return client.signAndSubmit({
    step: "deploy",
    unsignedTransaction: requireUnsignedXdr("deploySingleRelease", res.unsignedTransaction),
    signerSecret: cfg.callerSecret,
  });
}

export async function deployAndFundEscrow(params: {
  client: TrustlessWorkApiClient;
  cfg: SlaRuntimeConfig;
  batchName: string;
  amountUsd: number;
}): Promise<{ contractId: string; steps: SignedEscrowStepResult[] }> {
  const deployStep = await deploySingleEscrow(params);
  if (!deployStep.contractId) throw new Error("Escrow deployment succeeded without contractId");

  const fundRes = await params.client.fundEscrow({
    contractId: deployStep.contractId,
    signer: params.cfg.callerAddress,
    amount: params.amountUsd,
  });
  const fundStep = await params.client.signAndSubmit({
    step: "fund",
    unsignedTransaction: requireUnsignedXdr("fundEscrow", fundRes.unsignedTransaction),
    signerSecret: params.cfg.callerSecret,
  });
  return { contractId: deployStep.contractId, steps: [deployStep, fundStep] };
}

export async function invokeAsyncJobInProcess(params: {
  requestOrigin: string;
  contractId: string;
  callerAddress: string;
  batchName: string;
  simulateCrash: boolean;
}): Promise<ApiExecutionSummary> {
  const req = new Request(`${params.requestOrigin}/api/demo/async-job`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      [SLA_ESCROW_ID_HEADER]: params.contractId,
      [SLA_CALLER_HEADER]: params.callerAddress,
    },
    body: JSON.stringify({
      batchName: params.batchName,
      documentCount: 5,
      simulateCrash: params.simulateCrash,
    }),
  });
  const res = await asyncJobPost(req);
  return {
    httpStatus: res.status,
    slaStatus: res.headers.get("X-Tingi402-Sla-Status") ?? "unknown",
    elapsedMs: Number(res.headers.get("X-Tingi402-Elapsed-Ms") ?? "0"),
    outputSha256: res.headers.get("X-Tingi402-Output-Sha256"),
    disputeEligible: res.headers.get("X-Tingi402-Dispute-Eligible") === "true",
    body: await res.json().catch(() => null),
  };
}

async function submitMilestoneProof(params: {
  client: TrustlessWorkApiClient;
  cfg: SlaRuntimeConfig;
  contractId: string;
  apiResult: ApiExecutionSummary;
}): Promise<SignedEscrowStepResult> {
  const evidence = buildMilestoneEvidence({
    outputSha256: params.apiResult.outputSha256 ?? "missing",
    elapsedMs: params.apiResult.elapsedMs,
    httpStatus: params.apiResult.httpStatus,
  });
  const res = await params.client.changeMilestoneStatus({
    contractId: params.contractId,
    milestoneIndex: "0",
    newStatus: "Completed",
    newEvidence: evidence,
    serviceProvider: params.cfg.providerSignerAddress,
  });
  return params.client.signAndSubmit({
    step: "change-milestone-status",
    unsignedTransaction: requireUnsignedXdr("changeMilestoneStatus", res.unsignedTransaction),
    signerSecret: params.cfg.providerSignerSecret,
  });
}

export async function runHealthyReleaseSteps(params: {
  client: TrustlessWorkApiClient;
  cfg: SlaRuntimeConfig;
  contractId: string;
  apiResult: ApiExecutionSummary;
}): Promise<SignedEscrowStepResult[]> {
  const statusStep = await submitMilestoneProof(params);
  const approveRes = await params.client.approveMilestone({
    contractId: params.contractId,
    milestoneIndex: "0",
    approver: params.cfg.callerAddress,
  });
  const approveStep = await params.client.signAndSubmit({
    step: "approve-milestone",
    unsignedTransaction: requireUnsignedXdr("approveMilestone", approveRes.unsignedTransaction),
    signerSecret: params.cfg.callerSecret,
  });
  const releaseRes = await params.client.releaseFunds({
    contractId: params.contractId,
    releaseSigner: params.cfg.callerAddress,
  });
  const releaseStep = await params.client.signAndSubmit({
    step: "release-funds",
    unsignedTransaction: requireUnsignedXdr("releaseFunds", releaseRes.unsignedTransaction),
    signerSecret: params.cfg.callerSecret,
  });
  return [statusStep, approveStep, releaseStep];
}

export async function runDisputeRefundSteps(params: {
  client: TrustlessWorkApiClient;
  cfg: SlaRuntimeConfig;
  contractId: string;
  amountUsd: number;
}): Promise<SignedEscrowStepResult[]> {
  const disputeRes = await params.client.startDispute({
    contractId: params.contractId,
    signer: params.cfg.callerAddress,
  });
  const disputeStep = await params.client.signAndSubmit({
    step: "start-dispute",
    unsignedTransaction: requireUnsignedXdr("startDispute", disputeRes.unsignedTransaction),
    signerSecret: params.cfg.callerSecret,
  });
  const balances = await params.client.getEscrowBalances([params.contractId]).catch(() => []);
  const liveBalance =
    balances.find((b) => b.address === params.contractId)?.balance ?? params.amountUsd;
  const refundAmount = liveBalance > 0 ? liveBalance : params.amountUsd;

  const resolveRes = await params.client.resolveDispute({
    contractId: params.contractId,
    disputeResolver: params.cfg.arbiterAddress,
    distributions: [{ address: params.cfg.callerAddress, amount: refundAmount }],
  });
  const resolveStep = await params.client.signAndSubmit({
    step: "resolve-dispute",
    unsignedTransaction: requireUnsignedXdr("resolveDispute", resolveRes.unsignedTransaction),
    signerSecret: params.cfg.arbiterSecret,
  });
  return [disputeStep, resolveStep];
}
