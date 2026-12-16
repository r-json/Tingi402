import { Asset, Horizon, Keypair, rpc, xdr } from "@stellar/stellar-sdk";
import {
  DEFAULT_X402_PUBNET_FACILITATOR_URL,
  DEFAULT_X402_TESTNET_FACILITATOR_URL,
  parseLocalizedReceipt,
  STELLAR_PUBNET_HORIZON_URL,
  STELLAR_PUBNET_USDC_ISSUER,
  STELLAR_PUBNET_USDC_SAC,
  STELLAR_TESTNET_HORIZON_URL,
  STELLAR_TESTNET_RPC_URL,
  STELLAR_TESTNET_USDC_ISSUER,
  STELLAR_TESTNET_USDC_SAC,
  type LocalizedReceiptLineItem,
  type LocalizedReceiptOutput,
  type Tingi402Network,
} from "@tingi402/middleware";

export type ParsedReceiptLineItem = LocalizedReceiptLineItem;
export type ParsedReceiptOutput = LocalizedReceiptOutput;

export interface HorizonAccountSummary {
  address: string;
  funded: boolean;
  xlmBalance: string;
  usdcBalance: string | null;
  hasUsdcTrustline: boolean;
  explorerUrl: string;
}

function readEnv(key: string): string | undefined {
  const val = process.env[key]?.trim();
  return val && val.length > 0 ? val : undefined;
}

function formatStroopsToDecimal(raw: bigint): string {
  const neg = raw < 0n ? "-" : "";
  const abs = raw < 0n ? -raw : raw;
  const whole = abs / 10_000_000n;
  const frac = (abs % 10_000_000n).toString().padStart(7, "0");
  return `${neg}${whole.toString()}.${frac}`;
}

const DEFAULT_TESTNET_SLA_REGISTRY_CONTRACT =
  "CAO6OBG5ZYCT2PXKUUG3NGXPBNFISPC33OPXTCBDM44R7SYRUG4NFAPP";

function resolvePlaygroundSlaRegistryId(isPubnet: boolean): string | undefined {
  return (
    readEnv("NEXT_PUBLIC_SLA_REGISTRY_CONTRACT_ID") ??
    readEnv("SLA_REGISTRY_CONTRACT_ID") ??
    (isPubnet ? undefined : DEFAULT_TESTNET_SLA_REGISTRY_CONTRACT)
  );
}

function resolveNetworkDefaults(isPubnet: boolean) {
  return {
    network: (isPubnet ? "stellar:pubnet" : "stellar:testnet") as Tingi402Network,
    horizonUrl: isPubnet ? STELLAR_PUBNET_HORIZON_URL : STELLAR_TESTNET_HORIZON_URL,
    defaultFacilitator: isPubnet
      ? DEFAULT_X402_PUBNET_FACILITATOR_URL
      : DEFAULT_X402_TESTNET_FACILITATOR_URL,
    usdcIssuer: isPubnet ? STELLAR_PUBNET_USDC_ISSUER : STELLAR_TESTNET_USDC_ISSUER,
    usdcSac: isPubnet ? STELLAR_PUBNET_USDC_SAC : STELLAR_TESTNET_USDC_SAC,
    slaRegistryContractId: resolvePlaygroundSlaRegistryId(isPubnet),
  };
}

export function getPlaygroundServerConfig() {
  const isPubnet = readEnv("NEXT_PUBLIC_STELLAR_NETWORK") === "stellar:pubnet";
  const defaults = resolveNetworkDefaults(isPubnet);
  const envRpc = isPubnet ? readEnv("STELLAR_MAINNET_RPC_URL") : undefined;

  return {
    network: defaults.network,
    rpcUrl: envRpc ?? readEnv("STELLAR_RPC_URL") ?? STELLAR_TESTNET_RPC_URL,
    horizonUrl: defaults.horizonUrl,
    facilitatorUrl: readEnv("X402_FACILITATOR_URL") ?? defaults.defaultFacilitator,
    facilitatorApiKey: readEnv("X402_FACILITATOR_API_KEY") ?? readEnv("OZ_API_KEY"),
    payTo: readEnv("TINGI402_PAY_TO"),
    demoClientSecret: readEnv("DEMO_CLIENT_SECRET"),
    usdcIssuer: defaults.usdcIssuer,
    usdcSac: defaults.usdcSac,
    slaRegistryContractId: defaults.slaRegistryContractId,
  };
}

function accountExplorerUrl(address: string, network: Tingi402Network): string {
  const segment = network === "stellar:pubnet" ? "public" : "testnet";
  return `https://stellar.expert/explorer/${segment}/account/${address}`;
}

function emptyAccountSummary(address: string, explorerUrl: string): HorizonAccountSummary {
  return {
    address,
    funded: false,
    xlmBalance: "0",
    usdcBalance: null,
    hasUsdcTrustline: false,
    explorerUrl,
  };
}

async function fetchAccountViaStellarRpc(
  address: string,
  cfg: ReturnType<typeof getPlaygroundServerConfig>,
  explorerUrl: string
): Promise<HorizonAccountSummary> {
  const server = new rpc.Server(cfg.rpcUrl);
  const pubKey = Keypair.fromPublicKey(address).xdrPublicKey();
  const usdcAsset = new Asset("USDC", cfg.usdcIssuer);
  const accKey = xdr.LedgerKey.account(new xdr.LedgerKeyAccount({ accountId: pubKey }));
  const tlKey = xdr.LedgerKey.trustline(
    new xdr.LedgerKeyTrustLine({ accountId: pubKey, asset: usdcAsset.toTrustLineXDRObject() })
  );
  const res = await server.getLedgerEntries(accKey, tlKey);

  let xlmBalance: string | null = null;
  let usdcBalance: string | null = null;
  for (const entry of res.entries) {
    const val = entry.val as unknown as {
      type?: string;
      account?: { balance: bigint | { toString(): string } };
      trustLine?: { balance: bigint | { toString(): string } };
    };
    if (val.type === "account" && val.account) {
      xlmBalance = formatStroopsToDecimal(BigInt(val.account.balance.toString()));
    } else if (val.type === "trustline" && val.trustLine) {
      usdcBalance = formatStroopsToDecimal(BigInt(val.trustLine.balance.toString()));
    }
  }
  if (xlmBalance === null) return emptyAccountSummary(address, explorerUrl);
  return {
    address,
    funded: true,
    xlmBalance,
    usdcBalance,
    hasUsdcTrustline: usdcBalance !== null,
    explorerUrl,
  };
}

async function fetchAccountViaHorizonFallback(
  address: string,
  cfg: ReturnType<typeof getPlaygroundServerConfig>,
  explorerUrl: string
): Promise<HorizonAccountSummary> {
  const horizon = new Horizon.Server(cfg.horizonUrl);
  try {
    const account = await horizon.loadAccount(address);
    const native = account.balances.find((b) => b.asset_type === "native");
    const usdc = account.balances.find(
      (b) =>
        b.asset_type === "credit_alphanum4" &&
        b.asset_code === "USDC" &&
        b.asset_issuer === cfg.usdcIssuer
    );
    const usdcBalance = usdc ? usdc.balance : null;
    return {
      address,
      funded: true,
      xlmBalance: native ? native.balance : "0",
      usdcBalance,
      hasUsdcTrustline: usdcBalance !== null,
      explorerUrl,
    };
  } catch {
    return emptyAccountSummary(address, explorerUrl);
  }
}

/**
 * Fetches live account XLM + USDC trustline balances via Stellar RPC (`getLedgerEntries`)
 * per SDF best practices, falling back to Horizon only if RPC is unreachable.
 */
export async function fetchRpcAccountSummary(address: string): Promise<HorizonAccountSummary> {
  const cfg = getPlaygroundServerConfig();
  const explorerUrl = accountExplorerUrl(address, cfg.network);
  try {
    return await fetchAccountViaStellarRpc(address, cfg, explorerUrl);
  } catch {
    return fetchAccountViaHorizonFallback(address, cfg, explorerUrl);
  }
}

export async function fetchHorizonAccountSummary(address: string): Promise<HorizonAccountSummary> {
  return fetchRpcAccountSummary(address);
}

export function resolvePublicOrigin(req: Request): string {
  const url = new URL(req.url);
  const forwardedHost = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwardedHost || req.headers.get("host")?.trim();
  if (!host) return url.origin;
  const proto =
    req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || url.protocol.replace(":", "");
  return `${proto}://${host}`;
}

export function getDemoClientPublicKey(): string | null {
  const secret = readEnv("DEMO_CLIENT_SECRET");
  if (!secret) return null;
  try {
    return Keypair.fromSecret(secret).publicKey();
  } catch {
    return null;
  }
}

export function parsePhilippineReceipt(rawText: string): ParsedReceiptOutput {
  return parseLocalizedReceipt(rawText);
}

export { parseLocalizedReceipt };
