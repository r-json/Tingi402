import {
  withTingi402,
  type NextAppRouteHandler,
  type Tingi402HandlerContext,
} from "@tingi402/middleware/next";
import { getPlaygroundServerConfig } from "@/lib/tingi-server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

interface AsyncJobRequestBody {
  batchName?: string;
  documentCount?: number;
  simulateCrash?: boolean;
  simulateTimeout?: boolean;
}

let cachedHandler: NextAppRouteHandler | null = null;
let cachedKey = "";

function buildHealthyBatchResult(body: AsyncJobRequestBody, ctx: Tingi402HandlerContext) {
  const batchName = body.batchName?.trim() || "PH-BIR-Q4-Receipts-Batch";
  const count = Math.min(Math.max(Number(body.documentCount) || 5, 1), 25);
  const documents = Array.from({ length: count }, (_, idx) => ({
    index: idx + 1,
    orNumber: `OR-2026-${String(49100 + idx)}`,
    merchant: idx % 2 === 0 ? "Jollibee Foods Corp" : "Mercury Drug Corp",
    totalPhp: Number((185 + idx * 42.5).toFixed(2)),
    vat12Php: Number((185 + idx * 42.5 - (185 + idx * 42.5) / 1.12).toFixed(2)),
    status: "reconciled",
  }));
  const grandTotalPhp = Number(documents.reduce((acc, d) => acc + d.totalPhp, 0).toFixed(2));

  return {
    ok: true,
    service: "tingi402-bir-batch-ocr",
    batchName,
    escrowContractId: ctx.payment.escrowContractId,
    documentsProcessed: count,
    grandTotalPhp,
    currency: "PHP",
    documents,
  };
}

async function handleAsyncJob(req: Request, ctx: Tingi402HandlerContext): Promise<Response> {
  const body = (await req.json().catch(() => ({}))) as AsyncJobRequestBody;
  if (body.simulateTimeout) {
    await new Promise((resolve) => setTimeout(resolve, 16_000));
  }
  if (body.simulateCrash) {
    return Response.json(
      {
        ok: false,
        error: "upstream_ocr_worker_crashed",
        escrowContractId: ctx.payment.escrowContractId,
        message: "Simulated HTTP 500 upstream worker failure — SLA breached, dispute eligible.",
      },
      { status: 500 }
    );
  }
  return Response.json(buildHealthyBatchResult(body, ctx));
}

function getAsyncJobHandler(): NextAppRouteHandler | null {
  const cfg = getPlaygroundServerConfig();
  if (!cfg.payTo) return null;

  const twUrl =
    process.env.NEXT_PUBLIC_TRUSTLESS_WORK_API_URL?.trim() || "https://dev.api.trustlesswork.com";
  const twKey = process.env.NEXT_PUBLIC_TRUSTLESS_WORK_API_KEY?.trim() || "";
  const cacheKey = `${cfg.network}|${cfg.payTo}|${twUrl}|${twKey}`;
  if (cachedHandler && cachedKey === cacheKey) return cachedHandler;

  cachedHandler = withTingi402(
    {
      mode: "sla-escrow",
      priceUsd: "1.00",
      payTo: cfg.payTo,
      network: cfg.network,
      slaTimeoutMs: 15_000,
      trustlessWorkApiUrl: twUrl,
      trustlessWorkApiKey: twKey || undefined,
      verifyEscrowBalance: Boolean(twKey),
    },
    handleAsyncJob
  );
  cachedKey = cacheKey;
  return cachedHandler;
}

export async function POST(req: Request): Promise<Response> {
  const handler = getAsyncJobHandler();
  if (!handler) {
    return Response.json(
      {
        error: "server_not_configured",
        message: "TINGI402_PAY_TO is not configured. Run `pnpm setup:testnet` or set env vars.",
      },
      { status: 503 }
    );
  }
  return handler(req);
}
