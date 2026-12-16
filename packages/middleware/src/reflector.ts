import {
  Account,
  Contract,
  rpc,
  scValToNative,
  TransactionBuilder,
  xdr,
} from "@stellar/stellar-sdk";
import { withTransientRetry } from "./retry-utils.js";
import {
  DEFAULT_REFLECTOR_TESTNET_CONTRACT,
  DEFAULT_REFLECTOR_TESTNET_FX_CONTRACT,
  STELLAR_PUBNET_PASSPHRASE,
  STELLAR_TESTNET_PASSPHRASE,
  STELLAR_TESTNET_RPC_URL,
  type Tingi402Network,
} from "./types.js";

const READONLY_SIMULATION_SOURCE = "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";

export type ReflectorAssetQuery =
  { type: "Other"; symbol: string } | { type: "Stellar"; contractId: string };

export interface ReflectorPriceQuote {
  pair: string;
  asset: string;
  base: string;
  priceUsd: number;
  priceDecimalString: string;
  rawPrice: string;
  decimals: number;
  timestampSeconds: number;
  updatedAtIso: string;
  resolutionSeconds: number | null;
  ageSeconds: number;
  isStale: boolean;
  contractId: string;
  network: Tingi402Network;
}

export interface ReflectorQueryOptions {
  contractId?: string;
  rpcUrl?: string;
  network?: Tingi402Network;
  /** Optional hard staleness cap in seconds; throws when oracle quote age exceeds this bound. */
  maxStalenessSeconds?: number;
}

export interface UsdToXlmConversion {
  usdAmount: string;
  xlmAmount: string;
  xlmPerUsd: number;
  quote: ReflectorPriceQuote;
}

export function decodeSep40Price(
  rawPrice: bigint,
  decimals: number
): { decimalString: string; numeric: number } {
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 36) {
    throw new Error(`Invalid SEP-40 decimals value: ${decimals}`);
  }
  const sign = rawPrice < 0n ? "-" : "";
  const abs = rawPrice < 0n ? -rawPrice : rawPrice;
  const scale = 10n ** BigInt(decimals);
  const whole = abs / scale;
  const remainder = abs % scale;

  if (decimals === 0) {
    const decimalString = `${sign}${whole.toString()}`;
    return { decimalString, numeric: Number(decimalString) };
  }
  const fracTrimmed = remainder.toString().padStart(decimals, "0").replace(/0+$/, "");
  const decimalString = fracTrimmed
    ? `${sign}${whole.toString()}.${fracTrimmed}`
    : `${sign}${whole.toString()}`;
  return { decimalString, numeric: Number(decimalString) };
}

export function encodeReflectorAssetScVal(asset: ReflectorAssetQuery): xdr.ScVal {
  if (asset.type === "Other") {
    return xdr.ScVal.scvVec([
      xdr.ScVal.scvSymbol("Other"),
      xdr.ScVal.scvSymbol(asset.symbol.trim().toUpperCase()),
    ]);
  }
  return xdr.ScVal.scvVec([
    xdr.ScVal.scvSymbol("Stellar"),
    new Contract(asset.contractId).address().toScVal(),
  ]);
}

async function simulateReflectorCall(params: {
  server: rpc.Server;
  contractId: string;
  networkPassphrase: string;
  method: string;
  args?: xdr.ScVal[];
}): Promise<unknown> {
  const { server, contractId, networkPassphrase, method, args = [] } = params;
  const tx = new TransactionBuilder(new Account(READONLY_SIMULATION_SOURCE, "0"), {
    fee: "100",
    networkPassphrase,
  })
    .addOperation(new Contract(contractId).call(method, ...args))
    .setTimeout(30)
    .build();

  const simulation = await withTransientRetry(() => server.simulateTransaction(tx));
  if (rpc.Api.isSimulationError(simulation)) {
    throw new Error(
      `Reflector SEP-40 simulation failed (${contractId}.${method}): ${simulation.error}`
    );
  }
  if (!simulation.result?.retval) {
    throw new Error(`Reflector SEP-40 simulation returned no value (${contractId}.${method})`);
  }
  return scValToNative(simulation.result.retval);
}

function readTrimmedEnv(key: string): string | undefined {
  return process.env[key]?.trim() || undefined;
}

function resolveReflectorRpcUrl(isPubnet: boolean, explicit?: string): string {
  const envRpc = isPubnet ? readTrimmedEnv("STELLAR_MAINNET_RPC_URL") : undefined;
  const fallback = isPubnet ? undefined : STELLAR_TESTNET_RPC_URL;
  const rpcUrl = explicit ?? envRpc ?? readTrimmedEnv("STELLAR_RPC_URL") ?? fallback;
  if (!rpcUrl) {
    throw new Error("Mainnet Stellar RPC URL required (set STELLAR_MAINNET_RPC_URL or rpcUrl).");
  }
  return rpcUrl;
}

function resolveReflectorContractId(isPubnet: boolean, explicit?: string): string {
  const fallback = isPubnet ? undefined : DEFAULT_REFLECTOR_TESTNET_CONTRACT;
  const contractId = explicit ?? readTrimmedEnv("REFLECTOR_ORACLE_CONTRACT") ?? fallback;
  if (!contractId) throw new Error("Mainnet Reflector SEP-40 contractId required.");
  return contractId;
}

function resolveReflectorRuntime(options?: ReflectorQueryOptions) {
  const network: Tingi402Network = options?.network ?? "stellar:testnet";
  const isPubnet = network === "stellar:pubnet";
  return {
    network,
    rpcUrl: resolveReflectorRpcUrl(isPubnet, options?.rpcUrl),
    contractId: resolveReflectorContractId(isPubnet, options?.contractId),
    networkPassphrase: isPubnet ? STELLAR_PUBNET_PASSPHRASE : STELLAR_TESTNET_PASSPHRASE,
  };
}

function extractReflectorLabels(asset: ReflectorAssetQuery, rawBase: unknown) {
  const assetLabel = asset.type === "Other" ? asset.symbol.trim().toUpperCase() : asset.contractId;
  const baseLabel = Array.isArray(rawBase) && typeof rawBase[1] === "string" ? rawBase[1] : "USD";
  return { assetLabel, baseLabel };
}

export function evaluateReflectorFreshness(params: {
  timestampSeconds: number;
  resolutionSeconds: number | null;
  nowEpochSec?: number;
  maxStalenessSeconds?: number;
}): { ageSeconds: number; isStale: boolean } {
  const nowSec = params.nowEpochSec ?? Math.floor(Date.now() / 1000);
  const ageSeconds = Math.max(0, nowSec - params.timestampSeconds);
  const res = params.resolutionSeconds;
  const isStale = res !== null && res > 0 ? ageSeconds > res * 2 : false;
  if (params.maxStalenessSeconds !== undefined && ageSeconds > params.maxStalenessSeconds) {
    throw new Error(
      `Reflector SEP-40 price is stale (${ageSeconds}s old > max ${params.maxStalenessSeconds}s).`
    );
  }
  return { ageSeconds, isStale };
}

function extractPriceDataFields(rawLastPrice: unknown, contractId: string) {
  const rec = rawLastPrice as {
    price?: bigint | number | string;
    timestamp?: bigint | number | string;
  };
  if (rec.price === undefined || rec.timestamp === undefined) {
    throw new Error(`Unexpected SEP-40 PriceData shape from ${contractId}`);
  }
  const rawPriceBigInt = BigInt(rec.price);
  if (rawPriceBigInt <= 0n) {
    throw new Error(`Reflector SEP-40 returned non-positive raw price: ${rawPriceBigInt}`);
  }
  return { rawPriceBigInt, timestampSeconds: Number(BigInt(rec.timestamp)) };
}

function parseReflectorQuote(params: {
  asset: ReflectorAssetQuery;
  rawDecimals: unknown;
  rawBase: unknown;
  rawResolution: unknown;
  rawLastPrice: unknown;
  contractId: string;
  network: Tingi402Network;
  maxStalenessSeconds?: number;
}): ReflectorPriceQuote {
  const { rawPriceBigInt, timestampSeconds } = extractPriceDataFields(
    params.rawLastPrice,
    params.contractId
  );
  const decimals = Number(params.rawDecimals);
  const rawResNum = params.rawResolution != null ? Number(params.rawResolution) : NaN;
  const resolutionSeconds = Number.isFinite(rawResNum) && rawResNum > 0 ? rawResNum : null;
  const freshness = evaluateReflectorFreshness({
    timestampSeconds,
    resolutionSeconds,
    maxStalenessSeconds: params.maxStalenessSeconds,
  });
  const { decimalString, numeric } = decodeSep40Price(rawPriceBigInt, decimals);
  const { assetLabel, baseLabel } = extractReflectorLabels(params.asset, params.rawBase);

  return {
    pair: `${assetLabel}/${baseLabel}`,
    asset: assetLabel,
    base: baseLabel,
    priceUsd: numeric,
    priceDecimalString: decimalString,
    rawPrice: rawPriceBigInt.toString(),
    decimals,
    timestampSeconds,
    updatedAtIso: new Date(timestampSeconds * 1000).toISOString(),
    resolutionSeconds,
    ...freshness,
    contractId: params.contractId,
    network: params.network,
  };
}

export async function getReflectorPrice(
  asset: ReflectorAssetQuery,
  options?: ReflectorQueryOptions
): Promise<ReflectorPriceQuote | null> {
  const { network, rpcUrl, contractId, networkPassphrase } = resolveReflectorRuntime(options);
  const server = new rpc.Server(rpcUrl);
  const baseParams = { server, contractId, networkPassphrase };

  const [rawDecimals, rawBase, rawResolution, rawLastPrice] = await Promise.all([
    simulateReflectorCall({ ...baseParams, method: "decimals" }),
    simulateReflectorCall({ ...baseParams, method: "base" }).catch(() => ["Other", "USD"]),
    simulateReflectorCall({ ...baseParams, method: "resolution" }).catch(() => null),
    simulateReflectorCall({
      ...baseParams,
      method: "lastprice",
      args: [encodeReflectorAssetScVal(asset)],
    }),
  ]);

  if (rawLastPrice === null || rawLastPrice === undefined) return null;
  return parseReflectorQuote({
    asset,
    rawDecimals,
    rawBase,
    rawResolution,
    rawLastPrice,
    contractId,
    network,
    maxStalenessSeconds: options?.maxStalenessSeconds,
  });
}

export async function getXlmUsdPrice(
  options?: ReflectorQueryOptions
): Promise<ReflectorPriceQuote> {
  const configuredContract =
    options?.contractId ||
    readTrimmedEnv("REFLECTOR_ORACLE_CONTRACT") ||
    DEFAULT_REFLECTOR_TESTNET_CONTRACT;

  const primary = await getReflectorPrice(
    { type: "Other", symbol: "XLM" },
    { ...options, contractId: configuredContract }
  );
  if (primary) return primary;

  if (configuredContract !== DEFAULT_REFLECTOR_TESTNET_CONTRACT) {
    const fallback = await getReflectorPrice(
      { type: "Other", symbol: "XLM" },
      { ...options, contractId: DEFAULT_REFLECTOR_TESTNET_CONTRACT }
    );
    if (fallback) return fallback;
  }

  throw new Error(
    `Reflector SEP-40 oracle returned no XLM/USD price (checked ${configuredContract} and ${DEFAULT_REFLECTOR_TESTNET_CONTRACT}).`
  );
}

export async function getReflectorFxRate(
  currencyCode: string,
  options?: ReflectorQueryOptions
): Promise<ReflectorPriceQuote | null> {
  const contractId =
    options?.contractId ||
    readTrimmedEnv("REFLECTOR_FX_ORACLE_CONTRACT") ||
    DEFAULT_REFLECTOR_TESTNET_FX_CONTRACT;

  return getReflectorPrice(
    { type: "Other", symbol: currencyCode.trim().toUpperCase() },
    { ...options, contractId }
  );
}

export async function convertUsdToXlm(
  priceUsd: string,
  options?: ReflectorQueryOptions
): Promise<UsdToXlmConversion> {
  const cleanedUsd = priceUsd.trim().replace(/^\$/, "");
  const numericUsd = Number(cleanedUsd);
  if (!Number.isFinite(numericUsd) || numericUsd <= 0) {
    throw new Error(`Invalid USD amount for XLM conversion: "${priceUsd}"`);
  }

  const quote = await getXlmUsdPrice(options);
  if (quote.priceUsd <= 0) {
    throw new Error(`Reflector returned non-positive XLM/USD price: ${quote.priceUsd}`);
  }

  const xlmPerUsd = 1 / quote.priceUsd;
  return {
    usdAmount: cleanedUsd,
    xlmAmount: (numericUsd * xlmPerUsd).toFixed(6),
    xlmPerUsd,
    quote,
  };
}
