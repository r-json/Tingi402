import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  Asset,
  BASE_FEE,
  Horizon,
  Keypair,
  Operation,
  TransactionBuilder,
} from "@stellar/stellar-sdk";
import dotenv from "dotenv";
import {
  STELLAR_TESTNET_HORIZON_URL,
  STELLAR_TESTNET_PASSPHRASE,
  STELLAR_TESTNET_USDC_ISSUER,
} from "../src/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "../../..");
const envPath = path.join(rootDir, ".env");
const envExamplePath = path.join(rootDir, ".env.example");
const TESTNET_USDC = new Asset("USDC", STELLAR_TESTNET_USDC_ISSUER);

interface HorizonPathRecord {
  source_amount: string;
  path: Array<{ asset_type: string; asset_code?: string; asset_issuer?: string }>;
}

function upsertEnvValue(content: string, key: string, value: string): string {
  const regex = new RegExp(`^(${key}=)(.*)$`, "m");
  if (regex.test(content)) return content.replace(regex, `$1${value}`);
  const suffix = content.endsWith("\n") ? "" : "\n";
  return `${content}${suffix}${key}=${value}\n`;
}

async function fundWithFriendbot(publicKey: string): Promise<void> {
  const res = await fetch(`https://friendbot.stellar.org/?addr=${encodeURIComponent(publicKey)}`);
  if (res.ok) return;
  const body = await res.text();
  if (body.includes("createAccountAlreadyExist") || body.includes("already funded")) return;
  throw new Error(`Friendbot failed for ${publicKey} (${res.status}): ${body}`);
}

async function getUsdcBalance(horizon: Horizon.Server, publicKey: string): Promise<string | null> {
  const account = await horizon.loadAccount(publicKey);
  const line = account.balances.find(
    (b) =>
      b.asset_type === "credit_alphanum4" &&
      b.asset_code === "USDC" &&
      b.asset_issuer === STELLAR_TESTNET_USDC_ISSUER
  );
  return line ? line.balance : null;
}

async function ensureUsdcTrustline(horizon: Horizon.Server, keypair: Keypair): Promise<boolean> {
  if ((await getUsdcBalance(horizon, keypair.publicKey())) !== null) return false;
  const account = await horizon.loadAccount(keypair.publicKey());
  const tx = new TransactionBuilder(account, {
    fee: String(Number(BASE_FEE) * 2),
    networkPassphrase: STELLAR_TESTNET_PASSPHRASE,
  })
    .addOperation(Operation.changeTrust({ asset: TESTNET_USDC }))
    .setTimeout(60)
    .build();
  tx.sign(keypair);
  await horizon.submitTransaction(tx);
  return true;
}

async function fetchBestSdexPath(targetUsdcAmount: string): Promise<HorizonPathRecord | null> {
  const url = new URL(`${STELLAR_TESTNET_HORIZON_URL}/paths/strict-receive`);
  url.searchParams.set("source_assets", "native");
  url.searchParams.set("destination_asset_type", "credit_alphanum4");
  url.searchParams.set("destination_asset_code", "USDC");
  url.searchParams.set("destination_asset_issuer", STELLAR_TESTNET_USDC_ISSUER);
  url.searchParams.set("destination_amount", targetUsdcAmount);

  const res = await fetch(url);
  if (!res.ok) return null;
  const json = (await res.json()) as { _embedded?: { records?: HorizonPathRecord[] } };
  return json._embedded?.records?.[0] ?? null;
}

function buildSdexSwapOp(params: {
  destination: string;
  sendMax: string;
  destAmount: string;
  bestPath: HorizonPathRecord;
}) {
  const pathAssets = params.bestPath.path.map((hop) =>
    hop.asset_type === "native" ? Asset.native() : new Asset(hop.asset_code!, hop.asset_issuer!)
  );
  return Operation.pathPaymentStrictReceive({
    sendAsset: Asset.native(),
    sendMax: params.sendMax,
    destination: params.destination,
    destAsset: TESTNET_USDC,
    destAmount: params.destAmount,
    path: pathAssets,
  });
}

async function acquireTestnetUsdcViaSdex(
  horizon: Horizon.Server,
  keypair: Keypair,
  targetUsdcAmount = "10.0000000"
): Promise<{ acquired: boolean; txHash?: string; note: string }> {
  const bestPath = await fetchBestSdexPath(targetUsdcAmount);
  if (!bestPath) {
    return {
      acquired: false,
      note: "No XLM -> USDC SDEX path currently available; use https://faucet.circle.com/.",
    };
  }
  const sendMax = (Number(bestPath.source_amount) * 1.25).toFixed(7);
  const account = await horizon.loadAccount(keypair.publicKey());
  const op = buildSdexSwapOp({
    destination: keypair.publicKey(),
    sendMax,
    destAmount: targetUsdcAmount,
    bestPath,
  });
  const tx = new TransactionBuilder(account, {
    fee: String(Number(BASE_FEE) * 2),
    networkPassphrase: STELLAR_TESTNET_PASSPHRASE,
  })
    .addOperation(op)
    .setTimeout(60)
    .build();
  tx.sign(keypair);
  const result = await horizon.submitTransaction(tx);
  return {
    acquired: true,
    txHash: result.hash,
    note: `Swapped <= ${sendMax} Friendbot XLM -> ${targetUsdcAmount} Testnet USDC via SDEX`,
  };
}

async function ensureFacilitatorKey(envContent: string, existing?: string): Promise<string> {
  if (existing?.trim()) {
    console.log("[1/4] Keeping existing X402_FACILITATOR_API_KEY from .env");
    return envContent;
  }
  console.log("[1/4] Generating free OpenZeppelin x402 Testnet API key...");
  const ozRes = await fetch("https://channels.openzeppelin.com/testnet/gen");
  if (!ozRes.ok) throw new Error(`OpenZeppelin keygen failed (${ozRes.status})`);
  const { apiKey } = (await ozRes.json()) as { apiKey?: string };
  if (!apiKey) throw new Error("OpenZeppelin keygen returned no apiKey");
  console.log("  Saved X402_FACILITATOR_API_KEY to .env");
  return upsertEnvValue(envContent, "X402_FACILITATOR_API_KEY", apiKey);
}

async function ensureProviderWallet(
  horizon: Horizon.Server,
  envContent: string,
  existing?: string
): Promise<string> {
  if (!existing?.trim()) {
    console.log(
      "[2/4] Generating Provider Stellar Testnet keypair + Friendbot + USDC trustline..."
    );
    const kp = Keypair.random();
    await fundWithFriendbot(kp.publicKey());
    await ensureUsdcTrustline(horizon, kp);
    console.log(`  Provider Public : ${kp.publicKey()}`);
    console.log(`  Provider Secret : ${kp.secret()}`);
    return upsertEnvValue(envContent, "TINGI402_PAY_TO", kp.publicKey());
  }

  const addr = existing.trim();
  console.log(`[2/4] Keeping existing TINGI402_PAY_TO (${addr})`);
  await fundWithFriendbot(addr);
  const bal = await getUsdcBalance(horizon, addr);
  console.log(
    bal === null
      ? `  WARNING: ${addr} has NO Testnet USDC trustline (issuer ${STELLAR_TESTNET_USDC_ISSUER})`
      : `  Provider USDC trustline verified (balance: ${bal} USDC)`
  );
  return envContent;
}

async function ensureClientWallet(
  horizon: Horizon.Server,
  envContent: string,
  existing?: string
): Promise<string> {
  if (!existing?.trim()) {
    console.log(
      "[3/4] Generating Demo Client keypair + Friendbot + USDC trustline + Testnet USDC..."
    );
    const kp = Keypair.random();
    await fundWithFriendbot(kp.publicKey());
    await ensureUsdcTrustline(horizon, kp);
    const swap = await acquireTestnetUsdcViaSdex(horizon, kp, "10.0000000");
    console.log(`  Client Public   : ${kp.publicKey()}`);
    console.log(`  USDC Funding    : ${swap.note}`);
    if (swap.txHash)
      console.log(`  SDEX Swap Tx    : https://stellar.expert/explorer/testnet/tx/${swap.txHash}`);
    return upsertEnvValue(envContent, "DEMO_CLIENT_SECRET", kp.secret());
  }

  const kp = Keypair.fromSecret(existing.trim());
  console.log(`[3/4] Keeping existing DEMO_CLIENT_SECRET (${kp.publicKey()})`);
  await fundWithFriendbot(kp.publicKey());
  await ensureUsdcTrustline(horizon, kp);
  const bal = await getUsdcBalance(horizon, kp.publicKey());
  if (bal !== null && Number(bal) < 0.05) {
    const swap = await acquireTestnetUsdcViaSdex(horizon, kp, "10.0000000");
    console.log(`  Top-up USDC     : ${swap.note}`);
  } else {
    console.log(`  Client USDC balance: ${bal ?? "0"} USDC`);
  }
  return envContent;
}

async function ensureArbiterWallet(
  horizon: Horizon.Server,
  envContent: string,
  existing?: string
): Promise<string> {
  if (existing?.trim()) {
    console.log("[4/4] Keeping existing TRUSTLESS_WORK_ARBITER_SECRET from .env");
    return envContent;
  }
  console.log("[4/4] Generating Arbiter Testnet keypair (for Day 3 Trustless Work disputes)...");
  const kp = Keypair.random();
  await fundWithFriendbot(kp.publicKey());
  await ensureUsdcTrustline(horizon, kp);
  console.log(`  Arbiter Public  : ${kp.publicKey()}`);
  return upsertEnvValue(envContent, "TRUSTLESS_WORK_ARBITER_SECRET", kp.secret());
}

async function main(): Promise<void> {
  console.log("=================================================================");
  console.log("  Tingi402 — Stellar Testnet Wallet & Facilitator Bootstrap");
  console.log("=================================================================\n");

  if (!fs.existsSync(envPath)) fs.copyFileSync(envExamplePath, envPath);
  let envContent = fs.readFileSync(envPath, "utf8");
  const parsed = dotenv.parse(envContent);
  const horizon = new Horizon.Server(STELLAR_TESTNET_HORIZON_URL);

  envContent = await ensureFacilitatorKey(envContent, parsed.X402_FACILITATOR_API_KEY);
  envContent = await ensureProviderWallet(horizon, envContent, parsed.TINGI402_PAY_TO);
  envContent = await ensureClientWallet(horizon, envContent, parsed.DEMO_CLIENT_SECRET);
  envContent = await ensureArbiterWallet(horizon, envContent, parsed.TRUSTLESS_WORK_ARBITER_SECRET);

  fs.writeFileSync(envPath, envContent, "utf8");
  console.log("\nUpdated .env safely. Next step: run `pnpm verify:x402`!\n");
}

main().catch((err) => {
  console.error("\n[Tingi402 Testnet Setup Failed]");
  console.error(err instanceof Error ? (err.stack ?? err.message) : String(err));
  process.exit(1);
});
