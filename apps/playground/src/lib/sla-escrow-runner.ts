import { Keypair } from "@stellar/stellar-sdk";
import {
  anchorSlaOutcome,
  createTrustlessWorkClient,
  DEFAULT_TRUSTLESS_WORK_DEV_URL,
  normalizeResponseHashHex,
  stellarExpertContractUrl,
  trustlessWorkViewerUrl,
  type AnchorSlaOutcomeResult,
  type SlaRegistryOutcome,
} from "@tingi402/middleware";
import {
  deployAndFundEscrow,
  invokeAsyncJobInProcess,
  runDisputeRefundSteps,
  runHealthyReleaseSteps,
  type SlaRuntimeConfig,
} from "./sla-escrow-steps";
import {
  fetchHorizonAccountSummary,
  getPlaygroundServerConfig,
  type HorizonAccountSummary,
} from "./tingi-server";

export type SlaScenarioOutcome = "healthy" | "crash";
const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

function missingSlaEnvList(base: ReturnType<typeof getPlaygroundServerConfig>): string[] {
  const apiKey = process.env.NEXT_PUBLIC_TRUSTLESS_WORK_API_KEY?.trim();
  const arbiterSecret = process.env.TRUSTLESS_WORK_ARBITER_SECRET?.trim();
  return [
    !apiKey && "NEXT_PUBLIC_TRUSTLESS_WORK_API_KEY",
    !base.payTo && "TINGI402_PAY_TO",
    !base.demoClientSecret && "DEMO_CLIENT_SECRET",
    !arbiterSecret && "TRUSTLESS_WORK_ARBITER_SECRET",
  ].filter(Boolean) as string[];
}

function readSlaConfig(): { ok: true; cfg: SlaRuntimeConfig } | { ok: false; response: Response } {
  const base = getPlaygroundServerConfig();
  const missing = missingSlaEnvList(base);
  if (missing.length > 0) {
    return {
      ok: false,
      response: Response.json(
        {
          ok: false,
          error: "sla_escrow_not_configured",
          message: `Missing environment variables: ${missing.join(", ")}`,
        },
        { status: 503, headers: NO_STORE_HEADERS }
      ),
    };
  }
  const arbiterSecret = process.env.TRUSTLESS_WORK_ARBITER_SECRET!.trim();
  const providerSignerSecret = process.env.TINGI402_PROVIDER_SIGNER_SECRET?.trim() || arbiterSecret;
  return {
    ok: true,
    cfg: {
      apiUrl:
        process.env.NEXT_PUBLIC_TRUSTLESS_WORK_API_URL?.trim() || DEFAULT_TRUSTLESS_WORK_DEV_URL,
      apiKey: process.env.NEXT_PUBLIC_TRUSTLESS_WORK_API_KEY!.trim(),
      payTo: base.payTo!,
      callerSecret: base.demoClientSecret!,
      callerAddress: Keypair.fromSecret(base.demoClientSecret!).publicKey(),
      arbiterSecret,
      arbiterAddress: Keypair.fromSecret(arbiterSecret).publicKey(),
      providerSignerSecret,
      providerSignerAddress: Keypair.fromSecret(providerSignerSecret).publicKey(),
      network: base.network,
    },
  };
}

type AccountPair = { caller: HorizonAccountSummary; provider: HorizonAccountSummary };

async function loadAccountPair(callerAddress: string, payTo: string): Promise<AccountPair> {
  const [caller, provider] = await Promise.all([
    fetchHorizonAccountSummary(callerAddress),
    fetchHorizonAccountSummary(payTo),
  ]);
  return { caller, provider };
}

interface EscrowLifecycleParams {
  cfg: SlaRuntimeConfig;
  requestOrigin: string;
  outcome: SlaScenarioOutcome;
  batchName: string;
  amountUsd: number;
}

function buildLifecyclePayload(input: {
  params: EscrowLifecycleParams;
  startedAt: number;
  contractId: string;
  apiResult: Awaited<ReturnType<typeof invokeAsyncJobInProcess>>;
  steps: Awaited<ReturnType<typeof deployAndFundEscrow>>["steps"];
  registryAttestation: AnchorSlaOutcomeResult;
  before: AccountPair;
  after: AccountPair;
}) {
  return {
    ok: true,
    outcome: input.params.outcome,
    elapsedMs: Date.now() - input.startedAt,
    contractId: input.contractId,
    escrowViewerUrl: trustlessWorkViewerUrl(input.contractId),
    amountUsd: input.params.amountUsd,
    apiResult: input.apiResult,
    steps: input.steps,
    registryAttestation: input.registryAttestation,
    balances: {
      callerBefore: input.before.caller,
      callerAfter: input.after.caller,
      providerBefore: input.before.provider,
      providerAfter: input.after.provider,
    },
  };
}

function buildFailedAnchorResult(input: {
  jobId: string;
  outcome: SlaRegistryOutcome;
  contractId: string;
  outputSha256: string | null;
  network: SlaRuntimeConfig["network"];
  reason: string;
}): AnchorSlaOutcomeResult {
  const registryId = getPlaygroundServerConfig().slaRegistryContractId ?? null;
  return {
    anchored: false,
    reason: input.reason,
    jobId: input.jobId,
    outcome: input.outcome,
    responseHashHex: normalizeResponseHashHex(input.outputSha256, {
      jobId: input.jobId,
      escrowId: input.contractId,
      outcome: input.outcome,
    }),
    contractId: registryId,
    contractExplorerUrl: registryId ? stellarExpertContractUrl(registryId, input.network) : null,
    txHash: null,
    explorerUrl: null,
    stats: null,
  };
}

async function anchorOutcomeSafe(input: {
  cfg: SlaRuntimeConfig;
  contractId: string;
  apiResult: Awaited<ReturnType<typeof invokeAsyncJobInProcess>>;
  amountUsd: number;
}): Promise<AnchorSlaOutcomeResult> {
  const outcome: SlaRegistryOutcome = input.apiResult.disputeEligible ? "Refunded" : "Released";
  const jobId = `sla_${input.contractId.slice(1, 10)}_${Date.now().toString(36)}`;
  const amountStroops = BigInt(Math.round(input.amountUsd * 10_000_000));
  const registryContractId = getPlaygroundServerConfig().slaRegistryContractId;
  try {
    return await anchorSlaOutcome({
      jobId,
      provider: input.cfg.payTo,
      caller: input.cfg.callerAddress,
      escrowId: input.contractId,
      responseHashHex: input.apiResult.outputSha256,
      outcome,
      amountStroops,
      contractId: registryContractId,
      recorderSecret: input.cfg.arbiterSecret,
      network: input.cfg.network,
    });
  } catch (error) {
    return buildFailedAnchorResult({
      jobId,
      outcome,
      contractId: input.contractId,
      outputSha256: input.apiResult.outputSha256,
      network: input.cfg.network,
      reason: error instanceof Error ? error.message : String(error),
    });
  }
}

function mergeStepsWithAttestation(
  baseSteps: Awaited<ReturnType<typeof deployAndFundEscrow>>["steps"],
  attestation: AnchorSlaOutcomeResult
) {
  if (!attestation.anchored || !attestation.txHash) return baseSteps;
  return [
    ...baseSteps,
    {
      step: "anchor-sla-registry",
      status: "SUCCESS" as const,
      txHash: attestation.txHash,
      explorerUrl: attestation.explorerUrl ?? "",
      contractId: attestation.contractId ?? undefined,
      message: `Anchored ${attestation.outcome} SLA attestation on TingiSlaRegistry`,
    },
  ];
}

async function settleAndAnchorEscrow(input: {
  client: ReturnType<typeof createTrustlessWorkClient>;
  params: EscrowLifecycleParams;
  deployed: Awaited<ReturnType<typeof deployAndFundEscrow>>;
}) {
  const { client, params, deployed } = input;
  const apiResult = await invokeAsyncJobInProcess({
    requestOrigin: params.requestOrigin,
    contractId: deployed.contractId,
    callerAddress: params.cfg.callerAddress,
    batchName: params.batchName,
    simulateCrash: params.outcome === "crash",
  });
  const finalSteps = apiResult.disputeEligible
    ? await runDisputeRefundSteps({
        client,
        cfg: params.cfg,
        contractId: deployed.contractId,
        amountUsd: params.amountUsd,
      })
    : await runHealthyReleaseSteps({
        client,
        cfg: params.cfg,
        contractId: deployed.contractId,
        apiResult,
      });
  const registryAttestation = await anchorOutcomeSafe({
    cfg: params.cfg,
    contractId: deployed.contractId,
    apiResult,
    amountUsd: params.amountUsd,
  });
  const steps = mergeStepsWithAttestation([...deployed.steps, ...finalSteps], registryAttestation);
  return { apiResult, registryAttestation, steps };
}

async function executeEscrowLifecycle(params: EscrowLifecycleParams) {
  const { cfg, amountUsd } = params;
  const startedAt = Date.now();
  const before = await loadAccountPair(cfg.callerAddress, cfg.payTo);
  const client = createTrustlessWorkClient({
    apiUrl: cfg.apiUrl,
    apiKey: cfg.apiKey,
    network: cfg.network,
  });
  const deployed = await deployAndFundEscrow({
    client,
    cfg,
    batchName: params.batchName,
    amountUsd,
  });
  const settled = await settleAndAnchorEscrow({ client, params, deployed });
  const after = await loadAccountPair(cfg.callerAddress, cfg.payTo);

  return buildLifecyclePayload({
    params,
    startedAt,
    contractId: deployed.contractId,
    apiResult: settled.apiResult,
    steps: settled.steps,
    registryAttestation: settled.registryAttestation,
    before,
    after,
  });
}

export async function runLiveSlaEscrowDemo(params: {
  requestOrigin: string;
  outcome: SlaScenarioOutcome;
  batchName: string;
}): Promise<Response> {
  const loaded = readSlaConfig();
  if (!loaded.ok) return loaded.response;
  try {
    const payload = await executeEscrowLifecycle({ ...params, cfg: loaded.cfg, amountUsd: 1 });
    return Response.json(payload, { headers: NO_STORE_HEADERS });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return Response.json(
      { ok: false, error: "sla_escrow_execution_error", message },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
