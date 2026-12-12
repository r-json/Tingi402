import http from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Horizon, Keypair } from "@stellar/stellar-sdk";
import dotenv from "dotenv";
import {
  createTingi402FetchClient,
  createX402Gate,
  decodePaymentRequiredHeader,
  decodePaymentResponseHeader,
  STELLAR_TESTNET_HORIZON_URL,
  STELLAR_TESTNET_USDC_ISSUER,
  stellarExpertTxUrl,
} from "../src/index.js";
import { withTingi402, type NextAppRouteHandler } from "../src/next.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../../.env") });
dotenv.config();

interface AccountSnapshot {
  address: string;
  xlmBalance: string;
  usdcBalance: string | null;
}

interface VerifiedEnv {
  facilitatorUrl: string;
  facilitatorApiKey: string;
  payTo: string;
  clientSecret: string;
  rpcUrl: string;
}

function envValue(key: string): string {
  return process.env[key]?.trim() ?? "";
}

function loadRequiredEnv(): VerifiedEnv {
  const required = ["X402_FACILITATOR_API_KEY", "TINGI402_PAY_TO", "DEMO_CLIENT_SECRET"] as const;
  const missing = required.filter((key) => !envValue(key));

  if (missing.length > 0) {
    console.error(`Missing required environment variables in .env: ${missing.join(", ")}`);
    console.error(
      "Run `pnpm setup:testnet` to bootstrap Testnet accounts, then re-run `pnpm verify:x402`."
    );
    process.exit(1);
  }

  return {
    facilitatorUrl:
      envValue("X402_FACILITATOR_URL") || "https://channels.openzeppelin.com/x402/testnet",
    facilitatorApiKey: envValue("X402_FACILITATOR_API_KEY"),
    payTo: envValue("TINGI402_PAY_TO"),
    clientSecret: envValue("DEMO_CLIENT_SECRET"),
    rpcUrl: envValue("STELLAR_RPC_URL") || "https://soroban-testnet.stellar.org",
  };
}

async function inspectTestnetAccount(
  horizon: Horizon.Server,
  address: string
): Promise<AccountSnapshot> {
  const account = await horizon.loadAccount(address);
  let xlmBalance = "0";
  let usdcBalance: string | null = null;
  for (const balance of account.balances) {
    if (balance.asset_type === "native") xlmBalance = balance.balance;
    if (
      balance.asset_type === "credit_alphanum4" &&
      balance.asset_code === "USDC" &&
      balance.asset_issuer === STELLAR_TESTNET_USDC_ISSUER
    ) {
      usdcBalance = balance.balance;
    }
  }
  return { address, xlmBalance, usdcBalance };
}

async function verifyTestnetAccounts(
  horizon: Horizon.Server,
  clientAddress: string,
  payTo: string
): Promise<{ buyerBefore: AccountSnapshot; sellerBefore: AccountSnapshot }> {
  console.log("[1/4] Checking Stellar Testnet accounts & USDC trustlines on Horizon...");
  const [buyerBefore, sellerBefore] = await Promise.all([
    inspectTestnetAccount(horizon, clientAddress),
    inspectTestnetAccount(horizon, payTo),
  ]);
  console.log(
    `  Buyer  (${buyerBefore.address}): ${buyerBefore.xlmBalance} XLM | ${buyerBefore.usdcBalance ?? "NO USDC TRUSTLINE"} USDC`
  );
  console.log(
    `  Seller (${sellerBefore.address}): ${sellerBefore.xlmBalance} XLM | ${sellerBefore.usdcBalance ?? "NO USDC TRUSTLINE"} USDC`
  );

  if (buyerBefore.usdcBalance === null || Number(buyerBefore.usdcBalance) < 0.01) {
    throw new Error(`Buyer ${clientAddress} needs a Testnet USDC trustline and >= 0.01 USDC.`);
  }
  if (sellerBefore.usdcBalance === null) {
    throw new Error(
      `Seller ${payTo} lacks a Testnet USDC trustline (issuer ${STELLAR_TESTNET_USDC_ISSUER}).`
    );
  }
  return { buyerBefore, sellerBefore };
}

function copyNodeHeaders(rawHeaders: http.IncomingHttpHeaders): Headers {
  const headers = new Headers();
  for (const [key, val] of Object.entries(rawHeaders)) {
    if (Array.isArray(val)) val.forEach((item) => headers.append(key, item));
    else if (val !== undefined) headers.set(key, val);
  }
  return headers;
}

async function readNodeBody(nodeReq: http.IncomingMessage): Promise<string | undefined> {
  const chunks: Buffer[] = [];
  for await (const chunk of nodeReq) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return chunks.length > 0 ? Buffer.concat(chunks).toString("utf8") : undefined;
}

async function toWebRequest(server: http.Server, nodeReq: http.IncomingMessage): Promise<Request> {
  const { port } = server.address() as AddressInfo;
  const method = nodeReq.method ?? "GET";
  const hasBody = method !== "GET" && method !== "HEAD";
  const body = hasBody ? await readNodeBody(nodeReq) : undefined;
  return new Request(`http://127.0.0.1:${port}${nodeReq.url ?? "/"}`, {
    method,
    headers: copyNodeHeaders(nodeReq.headers),
    body,
  });
}

async function startEphemeralServer(routeHandler: NextAppRouteHandler): Promise<{
  server: http.Server;
  endpointUrl: string;
}> {
  const server = http.createServer(async (nodeReq, nodeRes) => {
    try {
      const webRes = await routeHandler(await toWebRequest(server, nodeReq));
      nodeRes.statusCode = webRes.status;
      webRes.headers.forEach((value, key) => nodeRes.setHeader(key, value));
      nodeRes.end(Buffer.from(await webRes.arrayBuffer()));
    } catch (error) {
      nodeRes.statusCode = 500;
      nodeRes.setHeader("content-type", "application/json");
      nodeRes.end(JSON.stringify({ error: "internal_error", message: String(error) }));
    }
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  return { server, endpointUrl: `http://127.0.0.1:${port}/api/demo/receipt-ocr` };
}

async function runUnpaidProbe(endpointUrl: string): Promise<void> {
  console.log(`\n[3/4] Sending unauthenticated POST ${endpointUrl}...`);
  const probeRes = await fetch(endpointUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ receiptText: "JOLLIBEE BGC TOTAL PHP 245.00" }),
  });
  if (probeRes.status !== 402) throw new Error(`Expected HTTP 402, got HTTP ${probeRes.status}`);
  const raw = probeRes.headers.get("PAYMENT-REQUIRED");
  if (!raw) throw new Error("Missing PAYMENT-REQUIRED header on HTTP 402");
  const reqOption = decodePaymentRequiredHeader(raw).accepts[0];
  console.log(
    `  HTTP 402 verified | asset=${reqOption?.asset} | amount=${reqOption?.amount} | sponsored=${String(reqOption?.extra?.areFeesSponsored)}`
  );
}

async function runLivePaidCall(params: {
  endpointUrl: string;
  env: VerifiedEnv;
  horizon: Horizon.Server;
  clientAddress: string;
  buyerBefore: AccountSnapshot;
  sellerBefore: AccountSnapshot;
}): Promise<void> {
  console.log("\n[4/4] Signing Soroban SignAuthEntry & settling $0.01 USDC via OpenZeppelin...");
  const fetchWithPay = createTingi402FetchClient({
    signer: params.env.clientSecret,
    network: "stellar:testnet",
    rpcConfig: { url: params.env.rpcUrl, horizonUrl: STELLAR_TESTNET_HORIZON_URL },
    maxAmountPerPayment: "$0.05",
  });

  const paidRes = await fetchWithPay(params.endpointUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ receiptText: "JOLLIBEE BGC TOTAL PHP 245.00" }),
  });
  const bodyText = await paidRes.text();
  if (paidRes.status !== 200) throw new Error(`Paid call failed (${paidRes.status}): ${bodyText}`);

  const receipt = decodePaymentResponseHeader(paidRes.headers.get("PAYMENT-RESPONSE") ?? "");
  if (!receipt.transaction) throw new Error("Settlement missing txHash");
  const [buyerAfter, sellerAfter] = await Promise.all([
    inspectTestnetAccount(params.horizon, params.clientAddress),
    inspectTestnetAccount(params.horizon, params.env.payTo),
  ]);

  console.log("\n=== LIVE STELLAR TESTNET x402 SETTLEMENT CONFIRMED ===");
  console.log(`  Tx Hash       : ${receipt.transaction}`);
  console.log(`  Stellar Expert: ${stellarExpertTxUrl(receipt.transaction, "stellar:testnet")}`);
  console.log(
    `  Buyer Balance : ${params.buyerBefore.usdcBalance} -> ${buyerAfter.usdcBalance} USDC (XLM: ${params.buyerBefore.xlmBalance} -> ${buyerAfter.xlmBalance})`
  );
  console.log(
    `  Seller Balance: ${params.sellerBefore.usdcBalance} -> ${sellerAfter.usdcBalance} USDC`
  );
  console.log(JSON.stringify(JSON.parse(bodyText), null, 2));
}

async function main(): Promise<void> {
  const env = loadRequiredEnv();
  const clientAddress = Keypair.fromSecret(env.clientSecret).publicKey();
  const horizon = new Horizon.Server(STELLAR_TESTNET_HORIZON_URL);
  const { buyerBefore, sellerBefore } = await verifyTestnetAccounts(
    horizon,
    clientAddress,
    env.payTo
  );

  const gateConfig = {
    mode: "x402" as const,
    priceUsd: "0.01",
    payTo: env.payTo,
    network: "stellar:testnet" as const,
    description: "Tingi402 Day 1 Receipt OCR Verification Endpoint ($0.01 USDC)",
    facilitatorUrl: env.facilitatorUrl,
    facilitatorApiKey: env.facilitatorApiKey,
  };

  console.log(`\n[2/4] Querying live x402 facilitator (${env.facilitatorUrl}/supported)...`);
  const supported = await createX402Gate(gateConfig).inspectFacilitator();
  const kind = supported.kinds.find((k) => k.network === "stellar:testnet" && k.scheme === "exact");
  if (!kind) throw new Error(`Facilitator missing exact/stellar:testnet support`);

  const routeHandler = withTingi402(gateConfig, async (_req, ctx) =>
    Response.json({ ok: true, service: "tingi402-receipt-ocr", payment: ctx.payment })
  );
  const { server, endpointUrl } = await startEphemeralServer(routeHandler);
  try {
    await runUnpaidProbe(endpointUrl);
    await runLivePaidCall({ endpointUrl, env, horizon, clientAddress, buyerBefore, sellerBefore });
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
}

main().catch((err) => {
  console.error("\n[Tingi402 Day 1 Verification Failed]");
  console.error(err instanceof Error ? (err.stack ?? err.message) : String(err));
  process.exit(1);
});
