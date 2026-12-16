import fs from "node:fs";
import path from "node:path";
import { Asset, Keypair, rpc, xdr } from "@stellar/stellar-sdk";
import dotenv from "dotenv";
import {
  STELLAR_TESTNET_HORIZON_URL,
  STELLAR_TESTNET_RPC_URL,
  STELLAR_TESTNET_USDC_ISSUER,
} from "@tingi402/middleware";

export function loadTingiEnv(): void {
  const candidates = [
    path.resolve(process.cwd(), ".env"),
    path.resolve(process.cwd(), "../../.env"),
  ];
  for (const file of candidates) {
    if (fs.existsSync(file)) dotenv.config({ path: file });
  }
}

export interface CliHorizonAccount {
  address: string;
  funded: boolean;
  xlm: string;
  usdc: string | null;
}

interface HorizonBalanceRow {
  asset_type?: string;
  asset_code?: string;
  asset_issuer?: string;
  balance?: string;
}

function formatStroops(raw: bigint): string {
  const neg = raw < 0n ? "-" : "";
  const abs = raw < 0n ? -raw : raw;
  const whole = abs / 10_000_000n;
  const frac = (abs % 10_000_000n).toString().padStart(7, "0");
  return `${neg}${whole.toString()}.${frac}`;
}

async function fetchAccountViaRpc(address: string): Promise<CliHorizonAccount> {
  const rpcUrl = process.env.STELLAR_RPC_URL?.trim() || STELLAR_TESTNET_RPC_URL;
  const server = new rpc.Server(rpcUrl);
  const pubKey = Keypair.fromPublicKey(address).xdrPublicKey();
  const usdcAsset = new Asset("USDC", STELLAR_TESTNET_USDC_ISSUER);
  const accKey = xdr.LedgerKey.account(new xdr.LedgerKeyAccount({ accountId: pubKey }));
  const tlKey = xdr.LedgerKey.trustline(
    new xdr.LedgerKeyTrustLine({ accountId: pubKey, asset: usdcAsset.toTrustLineXDRObject() })
  );
  const res = await server.getLedgerEntries(accKey, tlKey);

  let xlm: string | null = null;
  let usdc: string | null = null;
  for (const entry of res.entries) {
    const val = entry.val as unknown as {
      type?: string;
      account?: { balance: bigint | { toString(): string } };
      trustLine?: { balance: bigint | { toString(): string } };
    };
    if (val.type === "account" && val.account) {
      xlm = formatStroops(BigInt(val.account.balance.toString()));
    } else if (val.type === "trustline" && val.trustLine) {
      usdc = formatStroops(BigInt(val.trustLine.balance.toString()));
    }
  }
  if (xlm === null) return { address, funded: false, xlm: "0.0000000", usdc: null };
  return { address, funded: true, xlm, usdc };
}

async function fetchAccountViaHorizonFallback(address: string): Promise<CliHorizonAccount> {
  const res = await fetch(`${STELLAR_TESTNET_HORIZON_URL}/accounts/${address}`);
  if (res.status === 404) return { address, funded: false, xlm: "0.0000000", usdc: null };
  if (!res.ok) throw new Error(`Horizon HTTP ${res.status} for ${address}`);
  const data = (await res.json()) as { balances?: HorizonBalanceRow[] };
  const balances = data.balances ?? [];
  const xlm = balances.find((b) => b.asset_type === "native")?.balance ?? "0.0000000";
  const usdc =
    balances.find((b) => b.asset_code === "USDC" && b.asset_issuer === STELLAR_TESTNET_USDC_ISSUER)
      ?.balance ?? null;
  return { address, funded: true, xlm, usdc };
}

/** Queries account balances via Stellar RPC first, falling back to Horizon if unreachable. */
export async function fetchCliRpcAccount(address: string): Promise<CliHorizonAccount> {
  try {
    return await fetchAccountViaRpc(address);
  } catch {
    return fetchAccountViaHorizonFallback(address);
  }
}

export async function fetchCliHorizonAccount(address: string): Promise<CliHorizonAccount> {
  return fetchCliRpcAccount(address);
}
