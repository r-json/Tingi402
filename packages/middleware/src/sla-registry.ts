import {
  Account,
  Address,
  BASE_FEE,
  Contract,
  Keypair,
  rpc,
  scValToNative,
  TransactionBuilder,
  xdr,
} from "@stellar/stellar-sdk";
import {
  emptyProviderStats,
  encodeRecordOutcomeInputScVal,
  normalizeResponseHashHex,
  normalizeSlaJobId,
  parseProviderStats,
  parseRawSlaRecord,
  type ProviderReliabilityStats,
  type SlaRegistryOutcome,
  type SlaRegistryRecord,
} from "./sla-registry-codec.js";
import {
  STELLAR_PUBNET_PASSPHRASE,
  STELLAR_TESTNET_PASSPHRASE,
  STELLAR_TESTNET_RPC_URL,
  stellarExpertContractUrl,
  stellarExpertTxUrl,
  type Tingi402Network,
} from "./types.js";

const READONLY_SIMULATION_SOURCE = "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";
const POLL_INTERVAL_MS = 1_200;
const POLL_MAX_ATTEMPTS = 25;

export interface SlaRegistryQueryOptions {
  contractId?: string;
  rpcUrl?: string;
  network?: Tingi402Network;
}

export interface AnchorSlaOutcomeParams {
  jobId: string;
  provider: string;
  caller: string;
  escrowId: string;
  responseHashHex?: string | null;
  outcome: SlaRegistryOutcome;
  amountStroops: bigint | number | string;
  contractId?: string;
  recorderSecret?: string;
  rpcUrl?: string;
  network?: Tingi402Network;
}

export interface AnchorSlaOutcomeResult {
  anchored: boolean;
  reason?: string;
  jobId: string;
  outcome: SlaRegistryOutcome;
  responseHashHex: string;
  contractId: string | null;
  contractExplorerUrl: string | null;
  txHash: string | null;
  explorerUrl: string | null;
  stats: ProviderReliabilityStats | null;
}

function readEnv(key: string): string | undefined {
  const value = process.env[key]?.trim();
  return value && value.length > 0 ? value : undefined;
}

export function resolveSlaRegistryContractId(explicit?: string): string | null {
  return (
    explicit?.trim() ||
    readEnv("NEXT_PUBLIC_SLA_REGISTRY_CONTRACT_ID") ||
    readEnv("SLA_REGISTRY_CONTRACT_ID") ||
    null
  );
}

function resolveRegistryRuntime(options?: SlaRegistryQueryOptions) {
  const network: Tingi402Network = options?.network ?? "stellar:testnet";
  const rpcUrl = options?.rpcUrl ?? readEnv("STELLAR_RPC_URL") ?? STELLAR_TESTNET_RPC_URL;
  const contractId = resolveSlaRegistryContractId(options?.contractId);
  const networkPassphrase =
    network === "stellar:pubnet" ? STELLAR_PUBNET_PASSPHRASE : STELLAR_TESTNET_PASSPHRASE;
  return { network, rpcUrl, contractId, networkPassphrase };
}

async function simulateRegistryRead(params: {
  server: rpc.Server;
  contractId: string;
  networkPassphrase: string;
  method: string;
  args: xdr.ScVal[];
}): Promise<unknown> {
  const tx = new TransactionBuilder(new Account(READONLY_SIMULATION_SOURCE, "0"), {
    fee: "100",
    networkPassphrase: params.networkPassphrase,
  })
    .addOperation(new Contract(params.contractId).call(params.method, ...params.args))
    .setTimeout(30)
    .build();

  const sim = await params.server.simulateTransaction(tx);
  if (rpc.Api.isSimulationError(sim)) {
    throw new Error(`TingiSlaRegistry.${params.method} simulation failed: ${sim.error}`);
  }
  return sim.result?.retval ? scValToNative(sim.result.retval) : null;
}

export async function getProviderReliability(
  providerAddress: string,
  options?: SlaRegistryQueryOptions
): Promise<ProviderReliabilityStats> {
  const runtime = resolveRegistryRuntime(options);
  if (!runtime.contractId) return emptyProviderStats(providerAddress, runtime.network, null);

  const server = new rpc.Server(runtime.rpcUrl);
  const raw = await simulateRegistryRead({
    server,
    contractId: runtime.contractId,
    networkPassphrase: runtime.networkPassphrase,
    method: "get_provider_stats",
    args: [new Address(providerAddress).toScVal()],
  });
  if (!raw || typeof raw !== "object") {
    return emptyProviderStats(providerAddress, runtime.network, runtime.contractId);
  }
  return parseProviderStats(raw as Record<string, unknown>, {
    provider: providerAddress,
    contractId: runtime.contractId,
    network: runtime.network,
  });
}

export async function getSlaRecord(
  jobId: string,
  options?: SlaRegistryQueryOptions
): Promise<SlaRegistryRecord | null> {
  const runtime = resolveRegistryRuntime(options);
  if (!runtime.contractId) return null;

  const server = new rpc.Server(runtime.rpcUrl);
  const raw = await simulateRegistryRead({
    server,
    contractId: runtime.contractId,
    networkPassphrase: runtime.networkPassphrase,
    method: "get_record",
    args: [xdr.ScVal.scvSymbol(normalizeSlaJobId(jobId))],
  });
  if (!raw || typeof raw !== "object") return null;
  return parseRawSlaRecord(raw as Record<string, unknown>);
}

async function pollTxConfirmation(server: rpc.Server, hash: string): Promise<void> {
  for (let i = 0; i < POLL_MAX_ATTEMPTS; i += 1) {
    const status = await server.getTransaction(hash);
    if (status.status === rpc.Api.GetTransactionStatus.SUCCESS) return;
    if (status.status === rpc.Api.GetTransactionStatus.FAILED) {
      throw new Error(`TingiSlaRegistry tx ${hash} failed on-chain`);
    }
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }
  throw new Error(`Timed out waiting for TingiSlaRegistry tx ${hash}`);
}

async function submitRecordOutcomeTx(params: {
  server: rpc.Server;
  contractId: string;
  networkPassphrase: string;
  recorderKeypair: Keypair;
  inputScVal: xdr.ScVal;
}): Promise<string> {
  const source = await params.server.getAccount(params.recorderKeypair.publicKey());
  const tx = new TransactionBuilder(source, {
    fee: BASE_FEE,
    networkPassphrase: params.networkPassphrase,
  })
    .addOperation(
      new Contract(params.contractId).call(
        "record_outcome",
        new Address(params.recorderKeypair.publicKey()).toScVal(),
        params.inputScVal
      )
    )
    .setTimeout(30)
    .build();

  const prepared = await params.server.prepareTransaction(tx);
  prepared.sign(params.recorderKeypair);
  const sent = await params.server.sendTransaction(prepared);
  if (sent.status === "ERROR") {
    throw new Error(
      `TingiSlaRegistry sendTransaction rejected: ${JSON.stringify(sent.errorResult)}`
    );
  }
  await pollTxConfirmation(params.server, sent.hash);
  return sent.hash;
}

function buildUnanchoredResult(input: {
  reason: string;
  jobId: string;
  outcome: SlaRegistryOutcome;
  responseHashHex: string;
  contractId: string | null;
  network: Tingi402Network;
}): AnchorSlaOutcomeResult {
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

async function executeAnchorOnChain(input: {
  runtime: ReturnType<typeof resolveRegistryRuntime> & { contractId: string };
  recorderSecret: string;
  jobId: string;
  responseHashHex: string;
  params: AnchorSlaOutcomeParams;
}): Promise<AnchorSlaOutcomeResult> {
  const { runtime, params, jobId, responseHashHex } = input;
  const server = new rpc.Server(runtime.rpcUrl);
  const inputScVal = encodeRecordOutcomeInputScVal({
    jobId,
    provider: params.provider,
    caller: params.caller,
    escrowId: params.escrowId,
    responseHashHex,
    outcome: params.outcome,
    amountStroops: BigInt(params.amountStroops),
  });
  const txHash = await submitRecordOutcomeTx({
    server,
    contractId: runtime.contractId,
    networkPassphrase: runtime.networkPassphrase,
    recorderKeypair: Keypair.fromSecret(input.recorderSecret),
    inputScVal,
  });
  const stats = await getProviderReliability(params.provider, runtime).catch(() => null);
  return {
    anchored: true,
    jobId,
    outcome: params.outcome,
    responseHashHex,
    contractId: runtime.contractId,
    contractExplorerUrl: stellarExpertContractUrl(runtime.contractId, runtime.network),
    txHash,
    explorerUrl: stellarExpertTxUrl(txHash, runtime.network),
    stats,
  };
}

export async function anchorSlaOutcome(
  params: AnchorSlaOutcomeParams
): Promise<AnchorSlaOutcomeResult> {
  const runtime = resolveRegistryRuntime(params);
  const jobId = normalizeSlaJobId(params.jobId);
  const responseHashHex = normalizeResponseHashHex(params.responseHashHex, {
    jobId,
    escrowId: params.escrowId,
    outcome: params.outcome,
  });
  const recorderSecret =
    params.recorderSecret?.trim() ||
    readEnv("SLA_REGISTRY_RECORDER_SECRET") ||
    readEnv("TRUSTLESS_WORK_ARBITER_SECRET");

  if (!runtime.contractId || !recorderSecret) {
    const reason = !runtime.contractId
      ? "NEXT_PUBLIC_SLA_REGISTRY_CONTRACT_ID is not configured."
      : "SLA_REGISTRY_RECORDER_SECRET / TRUSTLESS_WORK_ARBITER_SECRET is not configured.";
    return buildUnanchoredResult({
      reason,
      jobId,
      outcome: params.outcome,
      responseHashHex,
      contractId: runtime.contractId,
      network: runtime.network,
    });
  }

  return executeAnchorOnChain({
    runtime: { ...runtime, contractId: runtime.contractId },
    recorderSecret,
    jobId,
    responseHashHex,
    params,
  });
}

export * from "./sla-registry-codec.js";
