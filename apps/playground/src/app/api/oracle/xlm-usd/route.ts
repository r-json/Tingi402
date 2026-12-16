import {
  convertUsdToXlm,
  getReflectorFxRate,
  type ReflectorPriceQuote,
} from "@tingi402/middleware";

export const dynamic = "force-dynamic";

interface FxReferenceRow {
  pair: string;
  asset: string;
  priceUsd: number;
  unitsPerUsd: number | null;
  contractId: string;
  source: "reflector-sep40" | "live-fx" | "fallback-fx";
  updatedAtIso: string;
}

const CORRIDOR_FALLBACK_UNITS_PER_USD: Record<string, number> = {
  PHP: 58.5,
  CLP: 965.0,
  TRY: 38.5,
  BRL: 5.75,
  MXN: 19.9,
};

async function fetchGlobalFxRates(): Promise<{
  rates: Record<string, number>;
  updatedAtIso: string;
  live: boolean;
}> {
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD", {
      signal: AbortSignal.timeout(3_500),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as {
      rates?: Record<string, number>;
      time_last_update_unix?: number;
    };
    const updatedAtIso = data.time_last_update_unix
      ? new Date(data.time_last_update_unix * 1000).toISOString()
      : new Date().toISOString();
    return { rates: data.rates ?? {}, updatedAtIso, live: true };
  } catch {
    return { rates: {}, updatedAtIso: new Date().toISOString(), live: false };
  }
}

function buildRowFromReflector(fx: ReflectorPriceQuote): FxReferenceRow {
  return {
    pair: fx.pair,
    asset: fx.asset,
    priceUsd: fx.priceUsd,
    unitsPerUsd: fx.priceUsd > 0 ? Number((1 / fx.priceUsd).toFixed(4)) : null,
    contractId: fx.contractId,
    source: "reflector-sep40",
    updatedAtIso: fx.updatedAtIso,
  };
}

function buildCorridorRow(
  code: string,
  reflector: ReflectorPriceQuote | null,
  globalFx: { rates: Record<string, number>; updatedAtIso: string; live: boolean }
): FxReferenceRow {
  if (reflector && reflector.priceUsd > 0) return buildRowFromReflector(reflector);
  const liveUnits = globalFx.rates[code];
  const unitsPerUsd =
    typeof liveUnits === "number" && Number.isFinite(liveUnits) && liveUnits > 0
      ? Number(liveUnits.toFixed(4))
      : (CORRIDOR_FALLBACK_UNITS_PER_USD[code] ?? 1);
  return {
    pair: `${code}/USD`,
    asset: code,
    priceUsd: Number((1 / unitsPerUsd).toFixed(6)),
    unitsPerUsd,
    contractId: "global-fx-reference",
    source: typeof liveUnits === "number" && globalFx.live ? "live-fx" : "fallback-fx",
    updatedAtIso: globalFx.updatedAtIso,
  };
}

export async function GET(req: Request): Promise<Response> {
  const usdParam = new URL(req.url).searchParams.get("usd")?.trim() || "0.01";

  try {
    const [conversion, brlFx, mxnFx, globalFx] = await Promise.all([
      convertUsdToXlm(usdParam),
      getReflectorFxRate("BRL").catch(() => null),
      getReflectorFxRate("MXN").catch(() => null),
      fetchGlobalFxRates(),
    ]);

    const fxReference: FxReferenceRow[] = [
      buildCorridorRow("PHP", null, globalFx),
      buildCorridorRow("CLP", null, globalFx),
      buildCorridorRow("TRY", null, globalFx),
      buildCorridorRow("BRL", brlFx, globalFx),
      buildCorridorRow("MXN", mxnFx, globalFx),
    ];

    return Response.json(
      {
        ok: true,
        source: "reflector-sep40",
        usdAmount: conversion.usdAmount,
        xlmAmount: conversion.xlmAmount,
        xlmPerUsd: conversion.xlmPerUsd,
        quote: conversion.quote,
        fxReference,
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
