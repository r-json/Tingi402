import { Horizon, Keypair } from "@stellar/stellar-sdk";
import {
  DEFAULT_X402_TESTNET_FACILITATOR_URL,
  parseLocalizedReceipt,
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

export function getPlaygroundServerConfig() {
  const rawNet = readEnv("NEXT_PUBLIC_STELLAR_NETWORK");
  const network: Tingi402Network =
    rawNet === "stellar:pubnet" ? "stellar:pubnet" : "stellar:testnet";

  return {
    network,
    rpcUrl: readEnv("STELLAR_RPC_URL") ?? STELLAR_TESTNET_RPC_URL,
    horizonUrl: STELLAR_TESTNET_HORIZON_URL,
    facilitatorUrl: readEnv("X402_FACILITATOR_URL") ?? DEFAULT_X402_TESTNET_FACILITATOR_URL,
    facilitatorApiKey: readEnv("X402_FACILITATOR_API_KEY"),
    payTo: readEnv("TINGI402_PAY_TO"),
    demoClientSecret: readEnv("DEMO_CLIENT_SECRET"),
    usdcSac: STELLAR_TESTNET_USDC_SAC,
  };
}

export async function fetchHorizonAccountSummary(address: string): Promise<HorizonAccountSummary> {
  const horizon = new Horizon.Server(STELLAR_TESTNET_HORIZON_URL);
  const explorerUrl = `https://stellar.expert/explorer/testnet/account/${address}`;

  try {
    const account = await horizon.loadAccount(address);
    const native = account.balances.find((b) => b.asset_type === "native");
    const usdc = account.balances.find(
      (b) =>
        b.asset_type === "credit_alphanum4" &&
        b.asset_code === "USDC" &&
        b.asset_issuer === STELLAR_TESTNET_USDC_ISSUER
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
    return {
      address,
      funded: false,
      xlmBalance: "0",
      usdcBalance: null,
      hasUsdcTrustline: false,
      explorerUrl,
    };
  }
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
