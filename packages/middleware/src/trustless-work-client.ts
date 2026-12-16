import { Keypair, TransactionBuilder } from "@stellar/stellar-sdk";
import {
  DEFAULT_TRUSTLESS_WORK_DEV_URL,
  DEFAULT_TRUSTLESS_WORK_MAINNET_URL,
  STELLAR_PUBNET_PASSPHRASE,
  STELLAR_TESTNET_PASSPHRASE,
  stellarExpertTxUrl,
  type Tingi402Network,
} from "./types.js";

export interface TrustlessWorkRoles {
  approver: string;
  serviceProvider: string;
  platformAddress: string;
  releaseSigner: string;
  disputeResolver: string;
  receiver: string;
}

export interface TrustlessWorkTrustline {
  symbol: string;
  address: string;
}

export interface InitializeSingleReleasePayload {
  signer: string;
  engagementId: string;
  title: string;
  description: string;
  roles: TrustlessWorkRoles;
  amount: number;
  platformFee: number;
  milestones: Array<{ description: string }>;
  trustline: TrustlessWorkTrustline;
}

export interface FundEscrowPayload {
  contractId: string;
  signer: string;
  amount: number;
}

export interface ChangeMilestoneStatusPayload {
  contractId: string;
  milestoneIndex: string;
  newStatus: string;
  newEvidence: string;
  serviceProvider: string;
}

export interface ApproveMilestonePayload {
  contractId: string;
  milestoneIndex: string;
  approver: string;
}

export interface ReleaseFundsPayload {
  contractId: string;
  releaseSigner: string;
}

export interface StartDisputePayload {
  contractId: string;
  signer: string;
}

export interface ResolveDisputePayload {
  contractId: string;
  disputeResolver: string;
  distributions: Array<{ address: string; amount: number }>;
}

export interface TrustlessWorkUnsignedResponse {
  status: "SUCCESS" | "FAILED";
  unsignedTransaction?: string;
  message?: string;
}

export interface TrustlessWorkSendResponse {
  status: "SUCCESS" | "FAILED";
  message: string;
  contractId?: string;
  txHash?: string;
  escrow?: Record<string, unknown>;
}

export interface TrustlessWorkBalanceEntry {
  address: string;
  balance: number;
}

export interface SignedEscrowStepResult {
  step: string;
  status: "SUCCESS" | "FAILED";
  txHash: string;
  explorerUrl: string;
  contractId?: string;
  message: string;
}

export interface TrustlessWorkClientOptions {
  apiUrl?: string;
  apiKey: string;
  network?: Tingi402Network;
  fetchImpl?: typeof globalThis.fetch;
  timeoutMs?: number;
  maxRetries?: number;
  retryDelayMs?: number;
}

export interface TrustlessWorkApiClient {
  readonly apiUrl: string;
  readonly network: Tingi402Network;
  deploySingleRelease(
    payload: InitializeSingleReleasePayload
  ): Promise<TrustlessWorkUnsignedResponse>;
  fundEscrow(payload: FundEscrowPayload): Promise<TrustlessWorkUnsignedResponse>;
  changeMilestoneStatus(
    payload: ChangeMilestoneStatusPayload
  ): Promise<TrustlessWorkUnsignedResponse>;
  approveMilestone(payload: ApproveMilestonePayload): Promise<TrustlessWorkUnsignedResponse>;
  releaseFunds(payload: ReleaseFundsPayload): Promise<TrustlessWorkUnsignedResponse>;
  startDispute(payload: StartDisputePayload): Promise<TrustlessWorkUnsignedResponse>;
  resolveDispute(payload: ResolveDisputePayload): Promise<TrustlessWorkUnsignedResponse>;
  sendTransaction(signedXdr: string): Promise<TrustlessWorkSendResponse>;
  getEscrowBalances(addresses: string[]): Promise<TrustlessWorkBalanceEntry[]>;
  signAndSubmit(params: {
    step: string;
    unsignedTransaction: string;
    signerSecret: string;
  }): Promise<SignedEscrowStepResult>;
}

/**
 * Signs an unsigned Trustless Work Stellar XDR envelope using a Stellar Ed25519 secret key
 * and returns both the signed XDR and the deterministic 64-hex Stellar transaction hash.
 */
export function signTrustlessWorkXdr(
  unsignedXdr: string,
  signerSecret: string,
  network: Tingi402Network = "stellar:testnet"
): { signedXdr: string; txHash: string } {
  const passphrase =
    network === "stellar:pubnet" ? STELLAR_PUBNET_PASSPHRASE : STELLAR_TESTNET_PASSPHRASE;
  const tx = TransactionBuilder.fromXDR(unsignedXdr, passphrase);
  tx.sign(Keypair.fromSecret(signerSecret));
  return {
    signedXdr: tx.toXDR(),
    txHash: Buffer.from(tx.hash()).toString("hex"),
  };
}

const DEFAULT_TW_TIMEOUT_MS = 20_000;
const DEFAULT_TW_MAX_RETRIES = 2;
const DEFAULT_TW_RETRY_DELAY_MS = 400;
const RETRYABLE_HTTP_STATUSES = new Set([429, 502, 503, 504]);

interface TrustlessWorkRequestParams {
  fetchImpl: typeof globalThis.fetch;
  url: string;
  apiKey: string;
  method: "GET" | "POST";
  body?: unknown;
  retryable: boolean;
  timeoutMs: number;
  maxRetries: number;
  retryDelayMs: number;
}

async function executeTrustlessWorkFetch(params: TrustlessWorkRequestParams): Promise<Response> {
  const headers: Record<string, string> = { "x-api-key": params.apiKey };
  if (params.body !== undefined) headers["content-type"] = "application/json";
  const signal =
    params.timeoutMs > 0 && typeof AbortSignal?.timeout === "function"
      ? AbortSignal.timeout(params.timeoutMs)
      : undefined;
  return params.fetchImpl(params.url, {
    method: params.method,
    headers,
    body: params.body !== undefined ? JSON.stringify(params.body) : undefined,
    signal,
  });
}

async function sleepRetry(delayMs: number, attempt: number): Promise<void> {
  const wait = delayMs * (attempt + 1);
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
}

type SingleAttemptOutcome<T> = { ok: true; value: T } | { ok: false; error: Error; retry: boolean };

async function runSingleTrustlessWorkAttempt<T>(
  params: TrustlessWorkRequestParams
): Promise<SingleAttemptOutcome<T>> {
  try {
    const res = await executeTrustlessWorkFetch(params);
    const text = await res.text();
    const parsed = parseJsonSafe(text);
    if (res.ok) return { ok: true, value: parsed as T };
    const detail = extractApiError(parsed, text);
    const error = new Error(
      `Trustless Work API ${params.method} ${params.url} failed (${res.status}): ${detail}`
    );
    return { ok: false, error, retry: params.retryable && RETRYABLE_HTTP_STATUSES.has(res.status) };
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err));
    return { ok: false, error, retry: params.retryable };
  }
}

async function requestTrustlessWork<T>(params: TrustlessWorkRequestParams): Promise<T> {
  const attempts = params.retryable ? Math.max(0, params.maxRetries) + 1 : 1;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const outcome = await runSingleTrustlessWorkAttempt<T>(params);
    if (outcome.ok) return outcome.value;
    if (!outcome.retry || attempt >= attempts - 1) throw outcome.error;
    await sleepRetry(params.retryDelayMs, attempt);
  }
  throw new Error(`Trustless Work API request failed: ${params.url}`);
}

function parseJsonSafe(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return { message: raw };
  }
}

function extractApiError(parsed: unknown, fallback: string): string {
  if (parsed && typeof parsed === "object") {
    const obj = parsed as { message?: unknown; error?: unknown };
    if (typeof obj.message === "string") return obj.message;
    if (Array.isArray(obj.message)) return obj.message.join("; ");
    if (typeof obj.error === "string") return obj.error;
  }
  return fallback || "Unknown API error";
}

function buildBalanceQueryUrl(apiUrl: string, addresses: string[]): string {
  const url = new URL(`${apiUrl}/helper/get-multiple-escrow-balance`);
  for (const addr of addresses) {
    url.searchParams.append("addresses[]", addr);
  }
  return url.toString();
}

function createSignAndSubmit(
  sendTransaction: (signedXdr: string) => Promise<TrustlessWorkSendResponse>,
  network: Tingi402Network
): TrustlessWorkApiClient["signAndSubmit"] {
  return async ({ step, unsignedTransaction, signerSecret }) => {
    const { signedXdr, txHash } = signTrustlessWorkXdr(unsignedTransaction, signerSecret, network);
    const sent = await sendTransaction(signedXdr);
    const resolvedHash = sent.txHash || txHash;
    return {
      step,
      status: sent.status,
      txHash: resolvedHash,
      explorerUrl: stellarExpertTxUrl(resolvedHash, network),
      contractId: sent.contractId,
      message: sent.message,
    };
  };
}

function resolveApiBaseUrl(network: Tingi402Network, customUrl?: string): string {
  const defaultUrl =
    network === "stellar:pubnet"
      ? DEFAULT_TRUSTLESS_WORK_MAINNET_URL
      : DEFAULT_TRUSTLESS_WORK_DEV_URL;
  return (customUrl ?? defaultUrl).replace(/\/+$/, "");
}

function resolveBaseRequest(options: TrustlessWorkClientOptions) {
  return {
    fetchImpl: options.fetchImpl ?? globalThis.fetch,
    apiKey: options.apiKey,
    timeoutMs: options.timeoutMs ?? DEFAULT_TW_TIMEOUT_MS,
    maxRetries: options.maxRetries ?? DEFAULT_TW_MAX_RETRIES,
    retryDelayMs: options.retryDelayMs ?? DEFAULT_TW_RETRY_DELAY_MS,
  };
}

export function createTrustlessWorkClient(
  options: TrustlessWorkClientOptions
): TrustlessWorkApiClient {
  const network: Tingi402Network = options.network ?? "stellar:testnet";
  const apiUrl = resolveApiBaseUrl(network, options.apiUrl);
  const baseReq = resolveBaseRequest(options);
  const post = <T>(endpoint: string, body: unknown, retryable = true) =>
    requestTrustlessWork<T>({
      ...baseReq,
      url: `${apiUrl}${endpoint}`,
      method: "POST",
      body,
      retryable,
    });
  // Never blind-retry transaction broadcasts to avoid duplicate sequence errors
  const sendTransaction = (signedXdr: string) =>
    post<TrustlessWorkSendResponse>("/helper/send-transaction", { signedXdr }, false);
  const getEscrowBalances = (addresses: string[]) =>
    requestTrustlessWork<TrustlessWorkBalanceEntry[]>({
      ...baseReq,
      url: buildBalanceQueryUrl(apiUrl, addresses),
      method: "GET",
      retryable: true,
    });

  return {
    apiUrl,
    network,
    deploySingleRelease: (p) => post("/deployer/single-release", p),
    fundEscrow: (p) => post("/escrow/single-release/fund-escrow", p),
    changeMilestoneStatus: (p) => post("/escrow/single-release/change-milestone-status", p),
    approveMilestone: (p) => post("/escrow/single-release/approve-milestone", p),
    releaseFunds: (p) => post("/escrow/single-release/release-funds", p),
    startDispute: (p) => post("/escrow/single-release/dispute-escrow", p),
    resolveDispute: (p) => post("/escrow/single-release/resolve-dispute", p),
    sendTransaction,
    getEscrowBalances,
    signAndSubmit: createSignAndSubmit(sendTransaction, network),
  };
}
