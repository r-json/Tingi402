import { Keypair } from "@stellar/stellar-sdk";
import {
  createTrustlessWorkClient,
  DEFAULT_TRUSTLESS_WORK_DEV_URL,
  trustlessWorkViewerUrl,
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
        { status: 503 }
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
    balances: {
      callerBefore: input.before.caller,
      callerAfter: input.after.caller,
      providerBefore: input.before.provider,
      providerAfter: input.after.provider,
    },
  };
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
  const apiResult = await invokeAsyncJobInProcess({
    requestOrigin: params.requestOrigin,
    contractId: deployed.contractId,
    callerAddress: cfg.callerAddress,
    batchName: params.batchName,
    simulateCrash: params.outcome === "crash",
  });
  const finalSteps = apiResult.disputeEligible
    ? await runDisputeRefundSteps({ client, cfg, contractId: deployed.contractId, amountUsd })
    : await runHealthyReleaseSteps({ client, cfg, contractId: deployed.contractId, apiResult });
  const after = await loadAccountPair(cfg.callerAddress, cfg.payTo);

  return buildLifecyclePayload({
    params,
    startedAt,
    contractId: deployed.contractId,
    apiResult,
    steps: [...deployed.steps, ...finalSteps],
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
    return Response.json(payload);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return Response.json(
      { ok: false, error: "sla_escrow_execution_error", message },
      { status: 500 }
    );
  }
}
