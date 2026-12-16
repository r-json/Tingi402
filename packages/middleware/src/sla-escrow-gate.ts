import { convertToTokenAmount, validateStellarAssetAddress } from "@x402/stellar";
import { computeCanonicalSha256, evaluateSlaOutcome } from "./sla-proof.js";
import { createTrustlessWorkClient, type TrustlessWorkApiClient } from "./trustless-work-client.js";
import {
  DEFAULT_TRUSTLESS_WORK_DEV_URL,
  DEFAULT_TRUSTLESS_WORK_MAINNET_URL,
  resolveTingi402Config,
  STELLAR_PUBNET_USDC_ISSUER,
  STELLAR_TESTNET_USDC_ISSUER,
  STELLAR_USDC_DECIMALS,
  type ResolvedTingi402Config,
  type Tingi402Config,
  type Tingi402NextHandler,
  type Tingi402PaymentContext,
} from "./types.js";
import { attachHeadersToResponse } from "./x402-adapter.js";

export const SLA_ESCROW_ID_HEADER = "x-tingi402-escrow-id";
export const SLA_CALLER_HEADER = "x-tingi402-payer";

export interface CreateSlaEscrowGateOptions {
  trustlessWorkClient?: TrustlessWorkApiClient;
  /** Optional custom balance verifier (primarily for offline Vitest unit tests). */
  checkEscrowBalance?: (contractId: string) => Promise<number>;
}

export interface SlaEscrowGate {
  readonly config: ResolvedTingi402Config;
  handleRequest(
    req: Request,
    handler: Tingi402NextHandler,
    routeParams?: Record<string, string | string[]>
  ): Promise<Response>;
}

function buildEscrowRequiredResponse(config: ResolvedTingi402Config, reason: string): Response {
  return Response.json(
    {
      error: "escrow_required",
      protocol: "trustless-work",
      provider: "tingi402",
      mode: "sla-escrow",
      reason,
      network: config.network,
      priceUsd: config.normalizedPriceUsd,
      asset: config.resolvedAsset,
      trustlineIssuer:
        config.network === "stellar:pubnet"
          ? STELLAR_PUBNET_USDC_ISSUER
          : STELLAR_TESTNET_USDC_ISSUER,
      payTo: config.payTo,
      slaTimeoutMs: config.slaTimeoutMs,
      requiredHeader: "X-Tingi402-Escrow-Id",
    },
    { status: 402, headers: { "Cache-Control": "no-store" } }
  );
}

async function computeResponseProof(res: Response): Promise<string> {
  const cloned = res.clone();
  const contentType = cloned.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    const parsed = await cloned.json().catch(() => null);
    if (parsed !== null) {
      return computeCanonicalSha256(parsed);
    }
  }
  const text = await cloned.text();
  return computeCanonicalSha256(text);
}

async function runHandlerWithSlaTimeout(params: {
  req: Request;
  handler: Tingi402NextHandler;
  payment: Tingi402PaymentContext;
  routeParams?: Record<string, string | string[]>;
  slaTimeoutMs: number;
}): Promise<{ timedOut: true } | { timedOut: false; response: Response }> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<{ timedOut: true }>((resolve) => {
    timer = setTimeout(() => resolve({ timedOut: true }), params.slaTimeoutMs);
  });
  const workPromise = Promise.resolve(
    params.handler(params.req, { payment: params.payment, routeParams: params.routeParams })
  ).then((response) => ({ timedOut: false as const, response }));

  try {
    return await Promise.race([workPromise, timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function resolveTrustlessWorkApiUrl(config: ResolvedTingi402Config): string {
  if (config.trustlessWorkApiUrl) return config.trustlessWorkApiUrl;
  const envUrl = process.env.NEXT_PUBLIC_TRUSTLESS_WORK_API_URL?.trim();
  if (envUrl) return envUrl;
  return config.network === "stellar:pubnet"
    ? DEFAULT_TRUSTLESS_WORK_MAINNET_URL
    : DEFAULT_TRUSTLESS_WORK_DEV_URL;
}

function resolveBalanceChecker(
  config: ResolvedTingi402Config,
  options?: CreateSlaEscrowGateOptions
): ((contractId: string) => Promise<number>) | null {
  if (options?.checkEscrowBalance) return options.checkEscrowBalance;
  if (!config.verifyEscrowBalance) return null;

  const apiKey =
    config.trustlessWorkApiKey ?? process.env.NEXT_PUBLIC_TRUSTLESS_WORK_API_KEY?.trim();
  const client =
    options?.trustlessWorkClient ??
    (apiKey
      ? createTrustlessWorkClient({
          apiUrl: resolveTrustlessWorkApiUrl(config),
          apiKey,
          network: config.network,
        })
      : null);
  if (!client) return null;

  return async (contractId: string) => {
    const balances = await client.getEscrowBalances([contractId]);
    return balances.find((b) => b.address === contractId)?.balance ?? 0;
  };
}

function buildSlaPaymentContext(params: {
  config: ResolvedTingi402Config;
  contractId: string;
  payer: string;
  startedAtMs: number;
}): Tingi402PaymentContext {
  return {
    mode: "sla-escrow",
    network: params.config.network,
    txHash: null,
    explorerUrl: null,
    payer: params.payer,
    payTo: params.config.payTo,
    priceUsd: params.config.normalizedPriceUsd,
    asset: params.config.resolvedAsset,
    amountAtomic: convertToTokenAmount(params.config.normalizedPriceUsd, STELLAR_USDC_DECIMALS),
    feesSponsored: false,
    escrowContractId: params.contractId,
    slaDeadlineMs: params.startedAtMs + params.config.slaTimeoutMs,
  };
}

async function stampSlaResponse(params: {
  response: Response;
  contractId: string;
  startedAtMs: number;
  slaTimeoutMs: number;
}): Promise<Response> {
  const completedAtMs = Date.now();
  const isOk = params.response.status >= 200 && params.response.status < 300;
  const outputSha256 = isOk ? await computeResponseProof(params.response) : null;
  const evaluation = evaluateSlaOutcome({
    startedAtMs: params.startedAtMs,
    completedAtMs,
    slaTimeoutMs: params.slaTimeoutMs,
    httpStatus: params.response.status,
    outputSha256,
  });

  const headers: Record<string, string> = {
    "X-Tingi402-Mode": "sla-escrow",
    "X-Tingi402-Escrow-Id": params.contractId,
    "X-Tingi402-Sla-Status": evaluation.status,
    "X-Tingi402-Elapsed-Ms": String(evaluation.elapsedMs),
    "X-Tingi402-Dispute-Eligible": String(evaluation.disputeEligible),
    ...(outputSha256 ? { "X-Tingi402-Output-Sha256": outputSha256 } : {}),
  };
  return attachHeadersToResponse(params.response, headers);
}

function buildTimeoutBreachResponse(contractId: string, slaTimeoutMs: number): Response {
  return Response.json(
    {
      ok: false,
      error: "sla_timeout_breach",
      escrowContractId: contractId,
      slaTimeoutMs,
      disputeEligible: true,
      message: `Async API exceeded SLA deadline (${slaTimeoutMs}ms). Caller may open a Trustless Work dispute to recover escrowed USDC.`,
    },
    {
      status: 504,
      headers: {
        "X-Tingi402-Mode": "sla-escrow",
        "X-Tingi402-Escrow-Id": contractId,
        "X-Tingi402-Sla-Status": "breached_timeout",
        "X-Tingi402-Elapsed-Ms": String(slaTimeoutMs),
        "X-Tingi402-Dispute-Eligible": "true",
        "Cache-Control": "no-store",
      },
    }
  );
}

async function verifyEscrowHeader(params: {
  req: Request;
  config: ResolvedTingi402Config;
  balanceChecker: ((contractId: string) => Promise<number>) | null;
}): Promise<{ ok: true; contractId: string } | { ok: false; response: Response }> {
  const contractId = params.req.headers.get(SLA_ESCROW_ID_HEADER)?.trim() ?? "";
  if (!contractId || !validateStellarAssetAddress(contractId)) {
    return {
      ok: false,
      response: buildEscrowRequiredResponse(
        params.config,
        "Missing or invalid Soroban escrow contract ID in X-Tingi402-Escrow-Id header."
      ),
    };
  }
  if (params.balanceChecker) {
    const fundedBalance = await params.balanceChecker(contractId);
    const requiredAmount = Number(params.config.normalizedPriceUsd);
    if (fundedBalance < requiredAmount) {
      return {
        ok: false,
        response: buildEscrowRequiredResponse(
          params.config,
          `Escrow ${contractId} has funded balance ${fundedBalance} USDC; expected at least ${requiredAmount} USDC.`
        ),
      };
    }
  }
  return { ok: true, contractId };
}

export function createSlaEscrowGate(
  inputConfig: Tingi402Config,
  options?: CreateSlaEscrowGateOptions
): SlaEscrowGate {
  const config = resolveTingi402Config(inputConfig);
  const balanceChecker = resolveBalanceChecker(config, options);

  async function handleRequest(
    req: Request,
    handler: Tingi402NextHandler,
    routeParams?: Record<string, string | string[]>
  ): Promise<Response> {
    const check = await verifyEscrowHeader({ req, config, balanceChecker });
    if (!check.ok) return check.response;

    const startedAtMs = Date.now();
    const payer = req.headers.get(SLA_CALLER_HEADER)?.trim() ?? "";
    const payment = buildSlaPaymentContext({
      config,
      contractId: check.contractId,
      payer,
      startedAtMs,
    });

    const outcome = await runHandlerWithSlaTimeout({
      req,
      handler,
      payment,
      routeParams,
      slaTimeoutMs: config.slaTimeoutMs,
    });
    if (outcome.timedOut) {
      return buildTimeoutBreachResponse(check.contractId, config.slaTimeoutMs);
    }

    return stampSlaResponse({
      response: outcome.response,
      contractId: check.contractId,
      startedAtMs,
      slaTimeoutMs: config.slaTimeoutMs,
    });
  }

  return { config, handleRequest };
}
