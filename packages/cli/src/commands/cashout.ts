import { Keypair } from "@stellar/stellar-sdk";
import {
  buildReplayGaianStellarXdr,
  createTingiGaianClient,
  GAIAN_STELLAR_CHAIN_ID,
  SAMPLE_PH_QRPH_GCASH,
  STELLAR_TESTNET_USDC_ISSUER,
  tamperGaianXdrMemo,
  verifyGaianStellarTx,
  type ExpectedGaianOrder,
  type GaianXdrAuditResult,
} from "@tingi402/middleware";
import { loadTingiEnv } from "../lib/env.js";

export interface CashoutCommandOptions {
  qr?: string;
  amount: string;
  country: string;
  tamper?: boolean;
}

const REPLAY_DEPOSIT = Keypair.fromRawEd25519Seed(
  Buffer.from("tingi402-gaian-replay-deposit-v1")
).publicKey();

function printAuditTable(audit: GaianXdrAuditResult): void {
  console.log("\n--- 6-Point Anti-Blind-Signing XDR Security Audit ---");
  for (const check of Object.values(audit.checks)) {
    const badge = check.passed ? "[PASS]   " : "[BLOCKED]";
    console.log(`  ${badge} ${check.label.padEnd(22)} ${check.detail}`);
  }
  console.log(`\n  Verdict: ${audit.summary}\n`);
}

function buildCliReplayXdr(
  amount: string,
  country: string
): {
  unsignedXdr: string;
  expected: ExpectedGaianOrder;
} {
  const payer = process.env.TINGI402_PAY_TO?.trim() || REPLAY_DEPOSIT;
  const nowSec = Math.floor(Date.now() / 1000);
  const memoText = `GAIAN-${country}-${String(nowSec).slice(-6)}`;
  const expected: ExpectedGaianOrder = {
    expectedPayer: payer,
    expectedDepositAddress: REPLAY_DEPOSIT,
    expectedAssetCode: "USDC",
    expectedAssetIssuer: STELLAR_TESTNET_USDC_ISSUER,
    expectedAmount: amount,
    expectedMemoText: memoText,
    network: "stellar:testnet",
    nowEpochSec: nowSec,
    maxOrderExpiresAtSec: nowSec + 180,
  };
  const unsignedXdr = buildReplayGaianStellarXdr({
    payer,
    depositAddress: REPLAY_DEPOSIT,
    assetCode: "USDC",
    assetIssuer: STELLAR_TESTNET_USDC_ISSUER,
    amount,
    memoText,
    minTimeSec: nowSec - 10,
    maxTimeSec: nowSec + 180,
  });
  return { unsignedXdr, expected };
}

function loadGaianKeys(): { apiKey: string; secretKey: string } | null {
  const apiKey = process.env.GAIAN_API_KEY?.trim();
  const secretKey = process.env.GAIAN_API_SECRET?.trim();
  if (!apiKey || !secretKey) {
    console.error("Missing GAIAN_API_KEY or GAIAN_API_SECRET in .env.");
    process.exitCode = 1;
    return null;
  }
  return { apiKey, secretKey };
}

async function runLiveGaianLookup(params: {
  keys: { apiKey: string; secretKey: string };
  qrString: string;
  country: string;
  amount: string;
}): Promise<void> {
  const client = createTingiGaianClient(params.keys);
  const [parsed, fx] = await Promise.all([
    client.parseQr({ qrString: params.qrString, country: params.country }),
    client.getExchangeRate({ country: params.country, settlementCurrency: "USDC" }),
  ]);
  const rateStr = fx.matched?.exchangeRate ?? "58.0000";
  const fiatCurrency = fx.matched?.fiatCurrency ?? "PHP";
  const fiatEst = Number((Number(params.amount) * Number(rateStr)).toFixed(2));
  console.log(
    `  Live parseQr : ${parsed.qrInfo.qrProvider.toUpperCase()} | ${parsed.qrInfo.bankBin} | ${parsed.qrInfo.accountNumber} (${parsed.qrInfo.country})`
  );
  console.log(
    `  Live FX Rate : 1 USDC = ${rateStr} ${fiatCurrency} ($${params.amount} USDC ≈ ${fiatEst} ${fiatCurrency})`
  );
  const quote = await client.attemptStellarQuote({
    qrString: params.qrString,
    fiatAmount: fiatEst,
    country: params.country,
    userId: process.env.GAIAN_USER_ID?.trim(),
  });
  if (!quote.liveQuoted) {
    console.log(
      `  KYC Gate     : ${quote.errorCode} (${quote.upstreamCode}) -> Verified Offline Replay Mode`
    );
  }
}

export async function runCashoutCommand(options: CashoutCommandOptions): Promise<void> {
  loadTingiEnv();
  const keys = loadGaianKeys();
  if (!keys) return;

  const qrString = (options.qr?.trim() || SAMPLE_PH_QRPH_GCASH).trim();
  const country = options.country.trim().toUpperCase();
  const amount = Number(options.amount).toFixed(2);

  console.log(`\n=== Tingi402 Cash-Out (Gaian v2 · Stellar Chain ${GAIAN_STELLAR_CHAIN_ID}) ===`);
  await runLiveGaianLookup({ keys, qrString, country, amount });

  const replay = buildCliReplayXdr(amount, country);
  const candidate = options.tamper
    ? tamperGaianXdrMemo(replay.unsignedXdr).tamperedXdr
    : replay.unsignedXdr;
  const audit = verifyGaianStellarTx(candidate, replay.expected);
  printAuditTable(audit);
  if (!audit.ok) process.exitCode = 1;
}
