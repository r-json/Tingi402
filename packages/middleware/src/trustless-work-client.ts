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

async function requestTrustlessWork<T>(params: {
  fetchImpl: typeof globalThis.fetch;
  url: string;
  apiKey: string;
  method: "GET" | "POST";
  body?: unknown;
}): Promise<T> {
  const headers: Record<string, string> = { "x-api-key": params.apiKey };
  if (params.body !== undefined) {
    headers["content-type"] = "application/json";
  }
  const res = await params.fetchImpl(params.url, {
    method: params.method,
    headers,
    body: params.body !== undefined ? JSON.stringify(params.body) : undefined,
  });

  const text = await res.text();
  const parsed = parseJsonSafe(text);
  if (!res.ok) {
    const detail = extractApiError(parsed, text);
    throw new Error(
      `Trustless Work API ${params.method} ${params.url} failed (${res.status}): ${detail}`
    );
  }
  return parsed as T;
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

export function createTrustlessWorkClient(
  options: TrustlessWorkClientOptions
): TrustlessWorkApiClient {
  const network: Tingi402Network = options.network ?? "stellar:testnet";
  const apiUrl = resolveApiBaseUrl(network, options.apiUrl);
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const post = <T>(endpoint: string, body: unknown) =>
    requestTrustlessWork<T>({
      fetchImpl,
      url: `${apiUrl}${endpoint}`,
      apiKey: options.apiKey,
      method: "POST",
      body,
    });
  const sendTransaction = (signedXdr: string) =>
    post<TrustlessWorkSendResponse>("/helper/send-transaction", { signedXdr });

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
    getEscrowBalances: (addresses) =>
      requestTrustlessWork<TrustlessWorkBalanceEntry[]>({
        fetchImpl,
        url: buildBalanceQueryUrl(apiUrl, addresses),
        apiKey: options.apiKey,
        method: "GET",
      }),
    signAndSubmit: createSignAndSubmit(sendTransaction, network),
  };
}
