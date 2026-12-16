import type { SettleResponse } from "@x402/core/types";
import {
  DEFAULT_PUBNET_HORIZON_URL,
  DEFAULT_TESTNET_HORIZON_URL,
  DEFAULT_TESTNET_RPC_URL,
  STELLAR_PUBNET_CAIP2,
  STELLAR_TESTNET_CAIP2,
  USDC_PUBNET_ADDRESS,
  USDC_TESTNET_ADDRESS,
  validateStellarAssetAddress,
  validateStellarDestinationAddress,
} from "@x402/stellar";
import { z } from "zod";

// ---------------------------------------------------------------------------
// Verified Stellar Network Constants (Testnet & Pubnet)
// ---------------------------------------------------------------------------

export const STELLAR_NETWORKS = {
  TESTNET: STELLAR_TESTNET_CAIP2,
  PUBNET: STELLAR_PUBNET_CAIP2,
} as const;

export const STELLAR_TESTNET_PASSPHRASE = "Test SDF Network ; September 2015";
export const STELLAR_PUBNET_PASSPHRASE = "Public Global Stellar Network ; September 2015";
export const STELLAR_NETWORK_PASSPHRASES = {
  "stellar:testnet": STELLAR_TESTNET_PASSPHRASE,
  "stellar:pubnet": STELLAR_PUBNET_PASSPHRASE,
} as const;

export const STELLAR_TESTNET_RPC_URL = DEFAULT_TESTNET_RPC_URL;
export const STELLAR_TESTNET_HORIZON_URL = DEFAULT_TESTNET_HORIZON_URL;
export const STELLAR_PUBNET_HORIZON_URL = DEFAULT_PUBNET_HORIZON_URL;

export const STELLAR_TESTNET_USDC_ISSUER =
  "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5";
export const STELLAR_PUBNET_USDC_ISSUER =
  "GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN";

export const STELLAR_TESTNET_USDC_SAC = USDC_TESTNET_ADDRESS;
export const STELLAR_PUBNET_USDC_SAC = USDC_PUBNET_ADDRESS;
export const STELLAR_USDC_DECIMALS = 7;

export const DEFAULT_X402_TESTNET_FACILITATOR_URL =
  "https://channels.openzeppelin.com/x402/testnet";
export const DEFAULT_X402_PUBNET_FACILITATOR_URL = "https://channels.openzeppelin.com/x402";

export const DEFAULT_TRUSTLESS_WORK_DEV_URL = "https://dev.api.trustlesswork.com";
export const DEFAULT_TRUSTLESS_WORK_MAINNET_URL = "https://api.trustlesswork.com";
export const TRUSTLESS_WORK_VIEWER_BASE = "https://viewer.trustlesswork.com";

/** Verified Reflector Testnet External CEX/DEX SEP-40 oracle (serves XLM/USD, BTC/USD, USDC/USD, etc.). */
export const DEFAULT_REFLECTOR_TESTNET_CONTRACT =
  "CCYOZJCOPG34LLQQ7N24YXBM7LL62R7ONMZ3G6WZAAYPB5OYKOMJRN63";

/** Verified Reflector Testnet Fiat FX SEP-40 oracle (serves EUR, MXN, ARS, BRL, THB vs USD). */
export const DEFAULT_REFLECTOR_TESTNET_FX_CONTRACT =
  "CCSSOHTBL3LEWUCBBEB5NJFC2OKFRC74OWEIJIZLRJBGAAU4VMU5NV4W";

/** Verified Reflector Testnet Stellar DEX SEP-40 oracle. */
export const DEFAULT_REFLECTOR_TESTNET_DEX_CONTRACT =
  "CAVLP5DH2GJPZMVO7IJY4CVOD5MWEFTJFVPD2YY2FQXOQHRGHK4D6HLP";

export const STELLAR_EXPERT_TESTNET_TX_BASE = "https://stellar.expert/explorer/testnet/tx";
export const STELLAR_EXPERT_PUBNET_TX_BASE = "https://stellar.expert/explorer/public/tx";
export const STELLAR_EXPERT_TESTNET_CONTRACT_BASE =
  "https://stellar.expert/explorer/testnet/contract";
export const STELLAR_EXPERT_PUBNET_CONTRACT_BASE =
  "https://stellar.expert/explorer/public/contract";

// ---------------------------------------------------------------------------
// Zod Schemas & Validation
// ---------------------------------------------------------------------------

export const Tingi402NetworkSchema = z.enum([STELLAR_TESTNET_CAIP2, STELLAR_PUBNET_CAIP2]);
export type Tingi402Network = z.infer<typeof Tingi402NetworkSchema>;

export const Tingi402ModeSchema = z.enum(["x402", "sla-escrow"]);
export type Tingi402Mode = z.infer<typeof Tingi402ModeSchema>;

export const SettlementTimingSchema = z.enum(["before-handler", "after-handler"]);
export type SettlementTiming = z.infer<typeof SettlementTimingSchema>;

const PRICE_USD_REGEX = /^\$?(?:0|[1-9]\d*)(?:\.\d{1,7})?$/;

export const PriceUsdSchema = z
  .string()
  .trim()
  .regex(
    PRICE_USD_REGEX,
    "priceUsd must be a positive decimal string (up to 7 decimals), e.g. '0.01' or '$0.01'"
  )
  .refine((val) => {
    const numeric = Number(val.replace(/^\$/, ""));
    return Number.isFinite(numeric) && numeric > 0;
  }, "priceUsd must be greater than zero");

export const StellarDestinationAddressSchema = z
  .string()
  .trim()
  .refine(
    (addr) => validateStellarDestinationAddress(addr),
    "payTo must be a valid Stellar destination address (G..., C..., or M...)"
  );

export const StellarAssetAddressSchema = z
  .string()
  .trim()
  .refine(
    (addr) => validateStellarAssetAddress(addr),
    "asset must be a valid Stellar SEP-41 contract address (C...)"
  );

export const Tingi402ConfigSchema = z.object({
  mode: Tingi402ModeSchema,
  priceUsd: PriceUsdSchema,
  payTo: StellarDestinationAddressSchema,
  network: Tingi402NetworkSchema.default(STELLAR_TESTNET_CAIP2),
  description: z.string().trim().min(1).default("Tingi402 pay-per-request API resource"),
  mimeType: z.string().trim().min(1).default("application/json"),
  facilitatorUrl: z.string().url().optional(),
  facilitatorApiKey: z.string().trim().min(1).optional(),
  facilitatorTimeoutMs: z.number().int().positive().max(120_000).default(30_000),
  maxTimeoutSeconds: z.number().int().positive().max(3600).default(300),
  asset: StellarAssetAddressSchema.optional(),
  settlementTiming: SettlementTimingSchema.default("before-handler"),
  slaTimeoutMs: z.number().int().positive().default(15_000),
  trustlessWorkApiUrl: z.string().url().optional(),
  trustlessWorkApiKey: z.string().trim().min(1).optional(),
  verifyEscrowBalance: z.boolean().default(true),
});

export type Tingi402Config = z.input<typeof Tingi402ConfigSchema>;
export type ResolvedTingi402Config = z.output<typeof Tingi402ConfigSchema> & {
  normalizedPriceUsd: string;
  x402Price: string;
  resolvedFacilitatorUrl: string;
  resolvedAsset: string;
};

// ---------------------------------------------------------------------------
// Payment Context & Handler Contracts
// ---------------------------------------------------------------------------

export interface Tingi402PaymentContext {
  /** Payment mode that gated this request. */
  mode: Tingi402Mode;
  /** CAIP-2 Stellar network identifier. */
  network: Tingi402Network;
  /** Confirmed Stellar transaction hash (64-char hex), or null in after-handler timing before settlement. */
  txHash: string | null;
  /** Clickable Stellar Expert explorer link for txHash, or null when txHash is not yet settled. */
  explorerUrl: string | null;
  /** Verified Stellar payer address (G... or C...). */
  payer: string;
  /** Recipient Stellar address receiving the payment. */
  payTo: string;
  /** Human-readable USD price without '$' prefix (e.g. "0.01"). */
  priceUsd: string;
  /** SEP-41 token contract address settled on Stellar (defaults to USDC SAC). */
  asset: string;
  /** Token amount in smallest atomic units (7 decimals for Stellar USDC). */
  amountAtomic: string;
  /** True when the x402 facilitator sponsored Stellar transaction gas fees. */
  feesSponsored: boolean;
  /** Decoded facilitator settlement receipt when settled before handler execution. */
  settleResponse?: SettleResponse;
  /** Trustless Work Soroban escrow contract ID (present in "sla-escrow" mode). */
  escrowContractId?: string;
  /** SLA deadline timestamp in ms since epoch (present in "sla-escrow" mode). */
  slaDeadlineMs?: number;
}

export interface Tingi402HandlerContext {
  payment: Tingi402PaymentContext;
  routeParams?: Record<string, string | string[]>;
}

export type Tingi402NextHandler = (
  req: Request,
  ctx: Tingi402HandlerContext
) => Response | Promise<Response>;

// ---------------------------------------------------------------------------
// Utility Helpers
// ---------------------------------------------------------------------------

export class Tingi402ConfigError extends Error {
  readonly code = "TINGI402_CONFIG_ERROR";

  constructor(message: string) {
    super(message);
    this.name = "Tingi402ConfigError";
  }
}

export function normalizePriceUsd(priceUsd: string): {
  raw: string;
  x402Price: string;
} {
  const parsed = PriceUsdSchema.parse(priceUsd);
  const raw = parsed.replace(/^\$/, "");
  return { raw, x402Price: `$${raw}` };
}

export function stellarExpertTxUrl(
  txHash: string,
  network: Tingi402Network = STELLAR_TESTNET_CAIP2
): string {
  const base =
    network === STELLAR_PUBNET_CAIP2
      ? STELLAR_EXPERT_PUBNET_TX_BASE
      : STELLAR_EXPERT_TESTNET_TX_BASE;
  return `${base}/${txHash}`;
}

export function stellarExpertContractUrl(
  contractId: string,
  network: Tingi402Network = STELLAR_TESTNET_CAIP2
): string {
  const base =
    network === STELLAR_PUBNET_CAIP2
      ? STELLAR_EXPERT_PUBNET_CONTRACT_BASE
      : STELLAR_EXPERT_TESTNET_CONTRACT_BASE;
  return `${base}/${contractId}`;
}

export function getDefaultUsdcContract(network: Tingi402Network): string {
  return network === STELLAR_PUBNET_CAIP2 ? STELLAR_PUBNET_USDC_SAC : STELLAR_TESTNET_USDC_SAC;
}

function safeUrlOrigin(url: string): string | null {
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

function shouldInheritEnvFacilitatorKey(
  parsedUrl: string | undefined,
  resolvedUrl: string
): boolean {
  if (!parsedUrl) return true;
  const resolvedOrigin = safeUrlOrigin(resolvedUrl);
  if (!resolvedOrigin) return false;
  if (resolvedOrigin === "https://channels.openzeppelin.com") return true;
  const envUrl = process.env.X402_FACILITATOR_URL?.trim();
  return Boolean(envUrl && safeUrlOrigin(envUrl) === resolvedOrigin);
}

function readEnvFacilitatorApiKey(): string | undefined {
  return (
    process.env.X402_FACILITATOR_API_KEY?.trim() || process.env.OZ_API_KEY?.trim() || undefined
  );
}

function resolveFacilitatorSettings(parsed: z.output<typeof Tingi402ConfigSchema>) {
  const defaultUrl =
    parsed.network === STELLAR_PUBNET_CAIP2
      ? DEFAULT_X402_PUBNET_FACILITATOR_URL
      : DEFAULT_X402_TESTNET_FACILITATOR_URL;
  const resolvedFacilitatorUrl =
    parsed.facilitatorUrl || process.env.X402_FACILITATOR_URL?.trim() || defaultUrl;
  const inheritKey = shouldInheritEnvFacilitatorKey(parsed.facilitatorUrl, resolvedFacilitatorUrl);
  return {
    resolvedFacilitatorUrl,
    facilitatorApiKey:
      parsed.facilitatorApiKey ?? (inheritKey ? readEnvFacilitatorApiKey() : undefined),
  };
}

export function resolveTingi402Config(input: Tingi402Config): ResolvedTingi402Config {
  const result = Tingi402ConfigSchema.safeParse(input);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join(".") || "config"}: ${issue.message}`)
      .join("; ");
    throw new Tingi402ConfigError(`Invalid Tingi402 configuration: ${details}`);
  }

  const parsed = result.data;
  const { raw, x402Price } = normalizePriceUsd(parsed.priceUsd);
  const { resolvedFacilitatorUrl, facilitatorApiKey } = resolveFacilitatorSettings(parsed);
  const resolvedAsset = parsed.asset ?? getDefaultUsdcContract(parsed.network);

  return {
    ...parsed,
    facilitatorApiKey,
    normalizedPriceUsd: raw,
    x402Price,
    resolvedFacilitatorUrl,
    resolvedAsset,
  };
}
