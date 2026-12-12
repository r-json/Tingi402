import {
  GaianClient,
  GaianError,
  type Environment,
  type PaymentResponse,
  type PlaceOrderResponse,
  type QRInfo,
  type QuoteResponse,
} from "@gaian-network/sdk";
import { GAIAN_STELLAR_CHAIN_ID } from "./gaian-verifier.js";

export interface GaianRateEntry {
  country: string;
  fiatCurrency: string;
  settlementCurrency: string;
  routeId: number;
  exchangeRate: string;
  capturedAt: string;
}

export interface GaianExchangeRateData {
  indicativeOnly: boolean;
  rates: GaianRateEntry[];
}

export interface GaianClientConfig {
  apiKey: string;
  secretKey: string;
  environment?: Environment;
}

export type GaianQuoteOutcome =
  | {
      liveQuoted: true;
      quote: QuoteResponse;
      order?: PlaceOrderResponse;
    }
  | {
      liveQuoted: false;
      errorCode: "gaian_kyc_required" | "gaian_quote_error";
      upstreamStatus: number | null;
      upstreamCode: string;
      upstreamMessage: string;
      replayAvailable: true;
    };

function isKycGateError(err: GaianError): boolean {
  const detailsStr = JSON.stringify(err.details ?? "").toUpperCase();
  const msgUpper = err.message.toUpperCase();
  return (
    err.statusCode === 403 ||
    err.statusCode === 404 ||
    err.code === "FORBIDDEN" ||
    detailsStr.includes("USER_NOT_ELIGIBLE") ||
    detailsStr.includes("KYC") ||
    msgUpper.includes("KYC") ||
    msgUpper.includes("NOT_ELIGIBLE") ||
    msgUpper.includes("USER NOT FOUND")
  );
}

function classifyQuoteError(err: unknown): Extract<GaianQuoteOutcome, { liveQuoted: false }> {
  if (err instanceof GaianError) {
    const kyc = isKycGateError(err);
    return {
      liveQuoted: false,
      errorCode: kyc ? "gaian_kyc_required" : "gaian_quote_error",
      upstreamStatus: err.statusCode ?? null,
      upstreamCode: err.code,
      upstreamMessage: err.message,
      replayAvailable: true,
    };
  }
  return {
    liveQuoted: false,
    errorCode: "gaian_quote_error",
    upstreamStatus: null,
    upstreamCode: "UNKNOWN",
    upstreamMessage: err instanceof Error ? err.message : String(err),
    replayAvailable: true,
  };
}

async function execParseQr(
  sdk: GaianClient,
  params: { qrString: string; country?: string }
): Promise<{ requestId: string; qrInfo: QRInfo }> {
  const resp = await sdk.parseQr({
    qrString: params.qrString.trim(),
    ...(params.country ? { country: params.country } : {}),
  });
  if (!resp.data) throw new Error("Gaian parseQr returned empty data.");
  return { requestId: resp.requestId, qrInfo: resp.data };
}

async function execExchangeRate(
  sdk: GaianClient,
  params?: { country?: string; settlementCurrency?: string }
): Promise<{ requestId: string; rates: GaianRateEntry[]; matched: GaianRateEntry | null }> {
  const country = params?.country ?? "PH";
  const settlementCurrency = params?.settlementCurrency ?? "USDC";
  const resp = await sdk.execute<PaymentResponse<GaianExchangeRateData>>({
    method: "GET",
    endpoint: "/api/v2/exchange-rate",
    params: { country, settlementCurrency },
  });
  const rates = resp.data?.rates ?? [];
  const matched = rates.find((r) => r.country === country) ?? rates[0] ?? null;
  return { requestId: resp.requestId, rates, matched };
}

async function execAttemptQuote(
  sdk: GaianClient,
  params: { qrString: string; fiatAmount: number; country?: string; userId?: string }
): Promise<GaianQuoteOutcome> {
  const userId = params.userId?.trim();
  if (!userId) {
    return {
      liveQuoted: false,
      errorCode: "gaian_kyc_required",
      upstreamStatus: 403,
      upstreamCode: "USER_NOT_ELIGIBLE",
      upstreamMessage:
        "Gaian v2 quote/order requires a KYC-verified userId (GAIAN_USER_ID). Showing Verified Offline Replay Mode.",
      replayAvailable: true,
    };
  }
  try {
    const q = await sdk.quote({
      qrString: params.qrString.trim(),
      amount: params.fiatAmount,
      country: params.country ?? "PH",
      chainId: GAIAN_STELLAR_CHAIN_ID,
      settlementCurrency: "USDC",
      userId,
    });
    if (!q.data) throw new Error("Gaian quote returned empty data.");
    return { liveQuoted: true, quote: q.data };
  } catch (err) {
    return classifyQuoteError(err);
  }
}

export function createTingiGaianClient(config: GaianClientConfig) {
  const environment: Environment = config.environment ?? "production";
  const sdk = new GaianClient({ apiKey: config.apiKey, secretKey: config.secretKey, environment });

  return {
    environment,
    sdk,
    parseQr: (params: { qrString: string; country?: string }) => execParseQr(sdk, params),
    getExchangeRate: (params?: { country?: string; settlementCurrency?: string }) =>
      execExchangeRate(sdk, params),
    attemptStellarQuote: (params: {
      qrString: string;
      fiatAmount: number;
      country?: string;
      userId?: string;
    }) => execAttemptQuote(sdk, params),
  };
}
