import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import { STELLAR_TESTNET_HORIZON_URL, STELLAR_TESTNET_USDC_ISSUER } from "@tingi402/middleware";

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

export async function fetchCliHorizonAccount(address: string): Promise<CliHorizonAccount> {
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
