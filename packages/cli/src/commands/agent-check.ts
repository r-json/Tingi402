import {
  convertUsdToXlm,
  createTingi402FetchClient,
  decodePaymentRequiredHeader,
  decodePaymentResponseHeader,
  getProviderReliability,
  stellarExpertTxUrl,
  type ProviderReliabilityStats,
} from "@tingi402/middleware";
import { loadTingiEnv } from "../lib/env.js";

export interface AgentCheckOptions {
  url: string;
  method: string;
  data?: string;
  maxUsd: string;
  minUptimeBps: string;
  provider?: string;
}

interface Probed402Challenge {
  status: number;
  payTo: string | null;
  priceUsd: string;
  amountAtomic: string | null;
  feesSponsored: boolean;
}

function atomicUsdcToUsd(amountAtomic: string): string {
  const num = Number(amountAtomic) / 10_000_000;
  return Number.isFinite(num) && num > 0
    ? num.toFixed(4).replace(/0+$/, "").replace(/\.$/, "")
    : "0.01";
}

function extractAcceptedChallenge(rawHeader: string | null) {
  if (!rawHeader) return null;
  const decoded = decodePaymentRequiredHeader(rawHeader);
  return decoded?.accepts?.[0] ?? null;
}

async function probeEndpoint402(opts: AgentCheckOptions): Promise<Probed402Challenge> {
  const res = await fetch(opts.url, {
    method: opts.method.toUpperCase(),
    headers: opts.data ? { "content-type": "application/json" } : undefined,
    body: opts.data,
  });
  const accepted = extractAcceptedChallenge(res.headers.get("payment-required"));
  const amountAtomic = accepted?.amount ?? null;
  return {
    status: res.status,
    payTo: accepted?.payTo ?? null,
    priceUsd: amountAtomic ? atomicUsdcToUsd(amountAtomic) : "0.01",
    amountAtomic,
    feesSponsored: Boolean(accepted?.extra?.areFeesSponsored),
  };
}

function logReliabilityCheck(stats: ProviderReliabilityStats): void {
  console.log("  [1/4] Soroban TingiSlaRegistry Pre-Pay Check");
  console.log(`        Provider     : ${stats.provider}`);
  console.log(`        Uptime Score : ${stats.reliabilityPercent} (${stats.reliabilityBps} bps)`);
  console.log(
    `        History      : ${stats.releasedCount} Released · ${stats.refundedCount} Refunded · $${stats.totalVolumeUsdc} USDC`
  );
  if (stats.contractExplorerUrl) {
    console.log(`        Contract     : ${stats.contractExplorerUrl}`);
  }
}

async function checkProviderUptime(opts: AgentCheckOptions, probe: Probed402Challenge) {
  const provider =
    opts.provider?.trim() || probe.payTo || process.env.TINGI402_PAY_TO?.trim() || "";
  if (!provider) return null;
  const stats = await getProviderReliability(provider);
  logReliabilityCheck(stats);

  const minBps = Number(opts.minUptimeBps) || 0;
  if (stats.configured && stats.reliabilityBps < minBps) {
    throw new Error(
      `Provider uptime ${stats.reliabilityBps} bps is below --min-uptime-bps ${minBps}; aborting payment.`
    );
  }
  return stats;
}

async function runPrePayChecks(opts: AgentCheckOptions, probe: Probed402Challenge) {
  const stats = await checkProviderUptime(opts, probe);
  console.log("  [2/4] HTTP 402 Payment Challenge Probed");
  console.log(
    `        Status       : HTTP ${probe.status} · $${probe.priceUsd} USDC · Gasless: ${probe.feesSponsored}`
  );

  if (Number(probe.priceUsd) > Number(opts.maxUsd)) {
    throw new Error(`Endpoint price $${probe.priceUsd} exceeds agent --max-usd $${opts.maxUsd}.`);
  }

  const xlmConv = await convertUsdToXlm(probe.priceUsd);
  console.log("  [3/4] Reflector SEP-40 Oracle Price Validation");
  console.log(
    `        XLM/USD      : $${xlmConv.quote.priceDecimalString} · $${probe.priceUsd} ≈ ${xlmConv.xlmAmount} XLM`
  );
  return { stats, xlmConv };
}

async function settlePaidCall(opts: AgentCheckOptions, secretKey: string) {
  const maxAmountPerPayment = opts.maxUsd.startsWith("$") ? opts.maxUsd : `$${opts.maxUsd}`;
  const fetchWithPay = createTingi402FetchClient({
    signer: secretKey,
    network: "stellar:testnet",
    maxAmountPerPayment,
  });

  console.log("  [4/4] Signing x402 Authorization (0 XLM Gas) & Settling USDC...");
  const res = await fetchWithPay(opts.url, {
    method: opts.method.toUpperCase(),
    headers: opts.data ? { "content-type": "application/json" } : undefined,
    body: opts.data,
  });
  const payHeader = res.headers.get("payment-response");
  const settled = payHeader ? decodePaymentResponseHeader(payHeader) : null;
  const body = await res.json().catch(() => null);
  return { status: res.status, ok: res.ok, txHash: settled?.transaction ?? null, body };
}

function buildAgentSummary(input: {
  options: AgentCheckOptions;
  probe: Probed402Challenge;
  stats: ProviderReliabilityStats | null;
  xlmConv: Awaited<ReturnType<typeof convertUsdToXlm>>;
  paid: Awaited<ReturnType<typeof settlePaidCall>>;
  explorerUrl: string | null;
}) {
  const { options, probe, stats, xlmConv, paid, explorerUrl } = input;
  return {
    ok: paid.ok,
    endpoint: options.url,
    httpStatus: paid.status,
    providerReliability: stats
      ? {
          provider: stats.provider,
          uptimeBps: stats.reliabilityBps,
          reliabilityPercent: stats.reliabilityPercent,
          releasedCount: stats.releasedCount,
          refundedCount: stats.refundedCount,
          contractId: stats.contractId,
          contractExplorerUrl: stats.contractExplorerUrl,
        }
      : null,
    reflectorValidation: {
      priceUsd: probe.priceUsd,
      xlmEquivalent: xlmConv.xlmAmount,
      xlmUsdRate: xlmConv.quote.priceDecimalString,
    },
    settlement: {
      txHash: paid.txHash,
      explorerUrl,
      feesSponsored: probe.feesSponsored,
    },
    response: paid.body,
  };
}

export async function runAgentCheckCommand(options: AgentCheckOptions): Promise<void> {
  loadTingiEnv();
  const secretKey = process.env.DEMO_CLIENT_SECRET?.trim();
  if (!secretKey) {
    console.error("Missing DEMO_CLIENT_SECRET in .env (Stellar Testnet S... key required).");
    process.exitCode = 1;
    return;
  }

  console.log(
    `\nTingi402 Autonomous AI Agent Check -> ${options.method.toUpperCase()} ${options.url}`
  );
  const probe = await probeEndpoint402(options);
  const { stats, xlmConv } = await runPrePayChecks(options, probe);
  const paid = await settlePaidCall(options, secretKey);
  const explorerUrl = paid.txHash ? stellarExpertTxUrl(paid.txHash, "stellar:testnet") : null;
  const summary = buildAgentSummary({ options, probe, stats, xlmConv, paid, explorerUrl });

  console.log("\nStructured Agent Output:");
  console.log(JSON.stringify(summary, null, 2));
  if (explorerUrl) console.log(`\nStellar Expert Proof: ${explorerUrl}\n`);
  if (!paid.ok) process.exitCode = 1;
}
