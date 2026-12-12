import { getGaianServerClient, normalizeUsdcAmount } from "@/lib/gaian-server";

export const dynamic = "force-dynamic";

export async function GET(req: Request): Promise<Response> {
  const loaded = getGaianServerClient();
  if (!loaded.ok) return loaded.response;

  const { searchParams } = new URL(req.url);
  const country = (searchParams.get("country")?.trim() || "PH").toUpperCase();
  const amountUsd = normalizeUsdcAmount(searchParams.get("amountUsd") ?? "5.00");

  try {
    const res = await loaded.client.getExchangeRate({ country, settlementCurrency: "USDC" });
    const rateNum = res.matched ? Number(res.matched.exchangeRate) : null;
    const estimatedFiat =
      rateNum !== null && Number.isFinite(rateNum)
        ? (Number(amountUsd) * rateNum).toFixed(2)
        : null;

    return Response.json(
      {
        ok: true,
        environment: loaded.client.environment,
        requestId: res.requestId,
        country,
        amountUsd,
        rate: res.matched,
        estimatedFiat,
        rates: res.rates,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return Response.json({ ok: false, error: "gaian_rate_failed", message }, { status: 502 });
  }
}
