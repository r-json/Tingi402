import { Keypair } from "@stellar/stellar-sdk";
import { getXlmUsdPrice } from "@tingi402/middleware";
import { fetchCliHorizonAccount, loadTingiEnv } from "../lib/env.js";

function formatAccountLine(label: string, acc: Awaited<ReturnType<typeof fetchCliHorizonAccount>>) {
  const usdc = acc.usdc !== null ? `${acc.usdc} USDC` : "NO USDC TRUSTLINE";
  const state = acc.funded ? `${acc.xlm} XLM | ${usdc}` : "UNFUNDED ON TESTNET";
  console.log(`  ${label.padEnd(8)} ${acc.address}`);
  console.log(`           ${state}`);
}

export async function runStatusCommand(): Promise<void> {
  loadTingiEnv();
  const buyerSecret = process.env.DEMO_CLIENT_SECRET?.trim();
  const sellerPub = process.env.TINGI402_PAY_TO?.trim();
  const buyerPub = buyerSecret ? Keypair.fromSecret(buyerSecret).publicKey() : null;

  console.log("\n=== Tingi402 Stellar Testnet Status ===");
  if (buyerPub) {
    formatAccountLine("Buyer", await fetchCliHorizonAccount(buyerPub));
  } else {
    console.log("  Buyer    (DEMO_CLIENT_SECRET not set)");
  }
  if (sellerPub) {
    formatAccountLine("Seller", await fetchCliHorizonAccount(sellerPub));
  } else {
    console.log("  Seller   (TINGI402_PAY_TO not set)");
  }

  console.log("\n--- Reflector SEP-40 Live Oracle (Soroban Testnet) ---");
  const quote = await getXlmUsdPrice();
  const xlm01 = (0.01 / quote.priceUsd).toFixed(4);
  const xlm100 = (1.0 / quote.priceUsd).toFixed(4);
  console.log(`  Contract : ${quote.contractId}`);
  console.log(`  XLM/USD  : $${quote.priceDecimalString} (decimals=${quote.decimals})`);
  console.log(`  $0.01    : ~${xlm01} XLM  |  $1.00 : ~${xlm100} XLM\n`);
}
