import type { GaianRateEntry } from "@tingi402/middleware";
import { getGaianServerClient, normalizeUsdcAmount } from "@/lib/gaian-server";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;
const lastGoodRateByCountry = new Map<string, GaianRateEntry>();

function computeEstimatedFiat(amountUsd: string, rate: GaianRateEntry | null): string | null {
  const rateNum = rate ? Number(rate.exchangeRate) : null;
  if (rateNum === null || !Number.isFinite(rateNum)) return null;
  return (Number(amountUsd) * rateNum).toFixed(2);
}

function buildRatePayload(params: {
  environment: string;
  requestId: string;
  country: string;
  amountUsd: string;
  rate: GaianRateEntry | null;
  rates: GaianRateEntry[];
  staleFallback?: boolean;
}) {
  return Response.json(
    {
      ok: true,
      ...(params.staleFallback ? { staleFallback: true } : {}),
      environment: params.environment,
      requestId: params.requestId,
      country: params.country,
      amountUsd: params.amountUsd,
      rate: params.rate,
      estimatedFiat: computeEstimatedFiat(params.amountUsd, params.rate),
      rates: params.rates,
    },
    { headers: NO_STORE_HEADERS }
  );
}

export async function GET(req: Request): Promise<Response> {
  const loaded = getGaianServerClient();
  if (!loaded.ok) return loaded.response;

  const { searchParams } = new URL(req.url);
  const country = (searchParams.get("country")?.trim() || "PH").toUpperCase();
  const amountUsd = normalizeUsdcAmount(searchParams.get("amountUsd") ?? "5.00");

  try {
    const res = await loaded.client.getExchangeRate({ country, settlementCurrency: "USDC" });
    if (res.matched) lastGoodRateByCountry.set(country, res.matched);
    return buildRatePayload({
      environment: loaded.client.environment,
      requestId: res.requestId,
      country,
      amountUsd,
      rate: res.matched,
      rates: res.rates,
    });
  } catch (error) {
    const cached = lastGoodRateByCountry.get(country) ?? null;
    if (cached) {
      return buildRatePayload({
        environment: loaded.client.environment,
        requestId: "cached-fallback",
        country,
        amountUsd,
        rate: cached,
        rates: [cached],
        staleFallback: true,
      });
    }
    const message = error instanceof Error ? error.message : String(error);
    return Response.json(
      { ok: false, error: "gaian_rate_failed", message },
      { status: 502, headers: NO_STORE_HEADERS }
    );
  }
}
