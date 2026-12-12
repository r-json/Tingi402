import {
  createTingi402FetchClient,
  decodePaymentResponseHeader,
  stellarExpertTxUrl,
} from "@tingi402/middleware";
import { loadTingiEnv } from "../lib/env.js";

export interface CallCommandOptions {
  url: string;
  method: string;
  data?: string;
  maxUsd: string;
}

export async function runCallCommand(options: CallCommandOptions): Promise<void> {
  loadTingiEnv();
  const secretKey = process.env.DEMO_CLIENT_SECRET?.trim();
  if (!secretKey) {
    console.error("Missing DEMO_CLIENT_SECRET in .env (Stellar Testnet S... key required).");
    process.exitCode = 1;
    return;
  }

  const maxAmountPerPayment = options.maxUsd.startsWith("$")
    ? options.maxUsd
    : `$${options.maxUsd}`;
  const fetchWithPay = createTingi402FetchClient({
    signer: secretKey,
    network: "stellar:testnet",
    maxAmountPerPayment,
  });

  console.log(
    `\nCalling ${options.method.toUpperCase()} ${options.url} (max $${options.maxUsd})...`
  );
  const res = await fetchWithPay(options.url, {
    method: options.method.toUpperCase(),
    headers: options.data ? { "content-type": "application/json" } : undefined,
    body: options.data,
  });

  const payHeader = res.headers.get("payment-response");
  const settled = payHeader ? decodePaymentResponseHeader(payHeader) : null;
  const text = await res.text();

  console.log(`  HTTP Status : ${res.status} ${res.statusText}`);
  if (settled?.transaction) {
    console.log(`  Tx Hash     : ${settled.transaction}`);
    console.log(`  Explorer    : ${stellarExpertTxUrl(settled.transaction, "stellar:testnet")}`);
  }
  console.log(`  Body        :\n${text}\n`);
  if (!res.ok) process.exitCode = 1;
}
