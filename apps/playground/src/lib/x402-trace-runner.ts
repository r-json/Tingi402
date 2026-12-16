import {
  createTingi402FetchClient,
  decodePaymentRequiredHeader,
  decodePaymentResponseHeader,
  decodePaymentSignatureHeader,
  stellarExpertTxUrl,
} from "@tingi402/middleware";
import { POST as receiptOcrPost } from "@/app/api/demo/receipt-ocr/route";
import {
  fetchHorizonAccountSummary,
  getDemoClientPublicKey,
  getPlaygroundServerConfig,
  type HorizonAccountSummary,
} from "./tingi-server";

export interface Challenge402Trace {
  status: number;
  rawPaymentRequiredHeader: string | null;
  decodedPaymentRequired: unknown;
}

export interface SignatureTrace {
  headerLength: number;
  x402Version: number;
  network: string;
  scheme: string;
  amountAtomic: string;
  asset: string;
  payTo: string;
  txPreview: string;
}

interface TraceCollector {
  challenge402: Challenge402Trace | null;
  signatureTrace: SignatureTrace | null;
}

interface BalancePair {
  buyer: HorizonAccountSummary | null;
  seller: HorizonAccountSummary;
}

interface FinalizeParams {
  finalRes: Response;
  startedAt: number;
  collector: TraceCollector;
  before: BalancePair;
  buyerKey: string | null;
  payTo: string;
  network: ReturnType<typeof getPlaygroundServerConfig>["network"];
}

function parseSignatureTrace(sigHeader: string): SignatureTrace | null {
  try {
    const decoded = decodePaymentSignatureHeader(sigHeader);
    const rawTx =
      typeof decoded.payload?.transaction === "string" ? decoded.payload.transaction : "";
    const txPreview = rawTx.length > 48 ? `${rawTx.slice(0, 28)}...${rawTx.slice(-16)}` : rawTx;
    return {
      headerLength: sigHeader.length,
      x402Version: decoded.x402Version,
      network: decoded.accepted.network,
      scheme: decoded.accepted.scheme,
      amountAtomic: decoded.accepted.amount,
      asset: decoded.accepted.asset,
      payTo: decoded.accepted.payTo,
      txPreview,
    };
  } catch {
    return null;
  }
}

function resolveRequestUrl(input: RequestInfo | URL): string {
  if (typeof input === "string") return input;
  if (input instanceof URL) return input.toString();
  return input.url;
}

async function normalizeFetchRequest(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Request> {
  const isReq = input instanceof Request;
  const headers = new Headers(isReq ? input.headers : undefined);
  if (init?.headers) new Headers(init.headers).forEach((v, k) => headers.set(k, v));
  const body =
    init?.body !== undefined ? init.body : isReq ? await input.clone().text() : undefined;
  return new Request(resolveRequestUrl(input), {
    method: init?.method ?? (isReq ? input.method : "POST"),
    headers,
    body,
  });
}

function createTracedInProcessFetch(collector: TraceCollector): typeof globalThis.fetch {
  return async (input, init) => {
    const internalReq = await normalizeFetchRequest(input, init);
    const sigHeader = internalReq.headers.get("payment-signature");
    if (sigHeader) collector.signatureTrace = parseSignatureTrace(sigHeader);

    const res = await receiptOcrPost(internalReq);
    if (res.status === 402 && !collector.challenge402) {
      const raw = res.headers.get("PAYMENT-REQUIRED");
      collector.challenge402 = {
        status: res.status,
        rawPaymentRequiredHeader: raw,
        decodedPaymentRequired: raw ? decodePaymentRequiredHeader(raw) : null,
      };
    }
    return res;
  };
}

function validateSandboxConfig(cfg: ReturnType<typeof getPlaygroundServerConfig>): Response | null {
  if (!cfg.payTo || !cfg.facilitatorApiKey) {
    return Response.json(
      {
        error: "server_not_configured",
        message: "Missing TINGI402_PAY_TO or X402_FACILITATOR_API_KEY in environment variables.",
      },
      { status: 503 }
    );
  }
  if (!cfg.demoClientSecret) {
    return Response.json(
      {
        error: "sandbox_wallet_not_configured",
        message:
          "DEMO_CLIENT_SECRET is not set. Run `pnpm setup:testnet` to provision a buyer wallet.",
      },
      { status: 503 }
    );
  }
  return null;
}

async function snapshotBalances(buyerKey: string | null, payTo: string): Promise<BalancePair> {
  const [buyer, seller] = await Promise.all([
    buyerKey ? fetchHorizonAccountSummary(buyerKey) : Promise.resolve(null),
    fetchHorizonAccountSummary(payTo),
  ]);
  return { buyer, seller };
}

function buildSettlementReceipt(
  status: number,
  rawReceipt: string | null,
  network: ReturnType<typeof getPlaygroundServerConfig>["network"]
) {
  const decodedPaymentResponse = rawReceipt ? decodePaymentResponseHeader(rawReceipt) : null;
  const txHash = decodedPaymentResponse?.transaction ?? null;
  return {
    status,
    txHash,
    explorerUrl: txHash ? stellarExpertTxUrl(txHash, network) : null,
    rawPaymentResponseHeader: rawReceipt,
    decodedPaymentResponse,
  };
}

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;
const TRANSIENT_FACILITATOR_STATUSES = new Set([429, 502, 503, 504]);

function extractFailureMessage(apiResponse: unknown, status: number): string {
  if (apiResponse && typeof apiResponse === "object") {
    const rec = apiResponse as { message?: unknown; reason?: unknown; error?: unknown };
    if (typeof rec.message === "string" && rec.message.trim()) return rec.message;
    if (typeof rec.reason === "string" && rec.reason.trim()) return rec.reason;
    if (typeof rec.error === "string" && rec.error.trim()) return rec.error;
  }
  return `x402 settlement failed with HTTP ${status}. Please retry.`;
}

async function finalizeTracedResponse(params: FinalizeParams): Promise<Response> {
  const apiResponse = await params.finalRes.json().catch(() => null);
  if (!params.finalRes.ok) {
    const message = extractFailureMessage(apiResponse, params.finalRes.status);
    const errBody = { ok: false, status: params.finalRes.status, error: "x402_payment_failed" };
    return Response.json(
      { ...errBody, message, ...params.collector, response: apiResponse },
      { status: params.finalRes.status, headers: NO_STORE_HEADERS }
    );
  }
  const after = await snapshotBalances(params.buyerKey, params.payTo);
  const rawReceipt = params.finalRes.headers.get("PAYMENT-RESPONSE");
  const settlement = buildSettlementReceipt(params.finalRes.status, rawReceipt, params.network);
  const balances = {
    buyerBefore: params.before.buyer,
    buyerAfter: after.buyer,
    sellerBefore: params.before.seller,
    sellerAfter: after.seller,
  };
  return Response.json(
    {
      ok: true,
      elapsedMs: Date.now() - params.startedAt,
      ...params.collector,
      settlement,
      balances,
      apiResponse,
    },
    { headers: NO_STORE_HEADERS }
  );
}

async function executePayWithSingleTransientRetry(
  fetchWithPay: ReturnType<typeof createTingi402FetchClient>,
  url: string,
  receiptText: string
): Promise<Response> {
  const init: RequestInit = {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ receiptText }),
  };
  const first = await fetchWithPay(url, init);
  if (first.ok || !TRANSIENT_FACILITATOR_STATUSES.has(first.status)) return first;
  await new Promise((resolve) => setTimeout(resolve, 700));
  return fetchWithPay(url, init);
}

function buildSandboxClient(
  cfg: ReturnType<typeof getPlaygroundServerConfig>,
  collector: TraceCollector
) {
  return createTingi402FetchClient({
    signer: cfg.demoClientSecret!,
    network: cfg.network,
    rpcConfig: { url: cfg.rpcUrl, horizonUrl: cfg.horizonUrl },
    maxAmountPerPayment: "$0.05",
    fetchImpl: createTracedInProcessFetch(collector),
  });
}

export async function runSandboxX402Payment(params: {
  requestOrigin: string;
  receiptText: string;
}): Promise<Response> {
  const cfg = getPlaygroundServerConfig();
  const configError = validateSandboxConfig(cfg);
  if (configError) return configError;

  const startedAt = Date.now();
  const buyerKey = getDemoClientPublicKey();
  const before = await snapshotBalances(buyerKey, cfg.payTo!);
  const collector: TraceCollector = { challenge402: null, signatureTrace: null };
  const fetchWithPay = buildSandboxClient(cfg, collector);

  try {
    const finalRes = await executePayWithSingleTransientRetry(
      fetchWithPay,
      `${params.requestOrigin}/api/demo/receipt-ocr`,
      params.receiptText
    );
    return finalizeTracedResponse({
      finalRes,
      startedAt,
      collector,
      before,
      buyerKey,
      payTo: cfg.payTo!,
      network: cfg.network,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return Response.json(
      { ok: false, error: "x402_execution_error", message, ...collector },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
