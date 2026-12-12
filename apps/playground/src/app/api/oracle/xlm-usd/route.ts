import {
  convertUsdToXlm,
  getReflectorFxRate,
  type ReflectorPriceQuote,
} from "@tingi402/middleware";

export const dynamic = "force-dynamic";

function formatFxReference(items: Array<ReflectorPriceQuote | null>) {
  return items
    .filter((item): item is ReflectorPriceQuote => item !== null)
    .map((fx) => ({
      pair: fx.pair,
      asset: fx.asset,
      priceUsd: fx.priceUsd,
      unitsPerUsd: fx.priceUsd > 0 ? Number((1 / fx.priceUsd).toFixed(4)) : null,
      contractId: fx.contractId,
      updatedAtIso: fx.updatedAtIso,
    }));
}

export async function GET(req: Request): Promise<Response> {
  const usdParam = new URL(req.url).searchParams.get("usd")?.trim() || "0.01";

  try {
    const [conversion, brlFx, mxnFx, eurFx] = await Promise.all([
      convertUsdToXlm(usdParam),
      getReflectorFxRate("BRL").catch(() => null),
      getReflectorFxRate("MXN").catch(() => null),
      getReflectorFxRate("EUR").catch(() => null),
    ]);

    return Response.json(
      {
        ok: true,
        source: "reflector-sep40",
        usdAmount: conversion.usdAmount,
        xlmAmount: conversion.xlmAmount,
        xlmPerUsd: conversion.xlmPerUsd,
        quote: conversion.quote,
        fxReference: formatFxReference([brlFx, mxnFx, eurFx]),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return Response.json(
      {
        ok: false,
        error: "reflector_oracle_error",
        message: error instanceof Error ? error.message : String(error),
      },
      { status: 502 }
    );
  }
}
