import {
  withTingi402,
  type NextAppRouteHandler,
  type Tingi402HandlerContext,
} from "@tingi402/middleware/next";
import { getPlaygroundServerConfig, parseLocalizedReceipt } from "@/lib/tingi-server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const DEFAULT_SAMPLE_RECEIPT = [
  "JOLLIBEE FOODS CORPORATION",
  "Bonifacio High Street Branch, Taguig",
  "TIN: 000-388-771-000 VAT",
  "OR NO: OR-2026-49102",
  "1x Chickenjoy 2pc w/ Rice PHP 179.00",
  "1x Jolly Spaghetti Regular PHP 66.00",
  "TOTAL PHP 245.00",
].join("\n");

let cachedHandler: NextAppRouteHandler | null = null;
let cachedKey = "";

async function handleReceiptOcr(req: Request, ctx: Tingi402HandlerContext): Promise<Response> {
  const body = (await req.json().catch(() => ({}))) as { receiptText?: string };
  const receiptText =
    typeof body.receiptText === "string" && body.receiptText.trim().length > 0
      ? body.receiptText
      : DEFAULT_SAMPLE_RECEIPT;

  const parsed = parseLocalizedReceipt(receiptText);
  return Response.json({
    ok: true,
    service: "tingi402-localized-receipt-ocr",
    corridor: parsed.corridor,
    parsed,
    payment: {
      mode: ctx.payment.mode,
      network: ctx.payment.network,
      txHash: ctx.payment.txHash,
      explorerUrl: ctx.payment.explorerUrl,
      payer: ctx.payment.payer,
      payTo: ctx.payment.payTo,
      priceUsd: ctx.payment.priceUsd,
      asset: ctx.payment.asset,
      amountAtomic: ctx.payment.amountAtomic,
      feesSponsored: ctx.payment.feesSponsored,
    },
  });
}

function getReceiptOcrHandler(): NextAppRouteHandler | null {
  const cfg = getPlaygroundServerConfig();
  if (!cfg.payTo) return null;

  const cacheKey = `${cfg.network}|${cfg.payTo}|${cfg.facilitatorUrl}|${cfg.facilitatorApiKey ?? ""}`;
  if (cachedHandler && cachedKey === cacheKey) return cachedHandler;

  cachedHandler = withTingi402(
    {
      mode: "x402",
      priceUsd: "0.01",
      payTo: cfg.payTo,
      network: cfg.network,
      description: "Philippine BIR POS Receipt OCR ($0.01 USDC per request)",
      facilitatorUrl: cfg.facilitatorUrl,
      facilitatorApiKey: cfg.facilitatorApiKey,
    },
    handleReceiptOcr
  );
  cachedKey = cacheKey;
  return cachedHandler;
}

export async function POST(req: Request): Promise<Response> {
  const handler = getReceiptOcrHandler();
  if (!handler) {
    return Response.json(
      {
        error: "server_not_configured",
        message:
          "TINGI402_PAY_TO is not configured. Run `pnpm setup:testnet` or set TINGI402_PAY_TO.",
      },
      { status: 503 }
    );
  }
  return handler(req);
}
