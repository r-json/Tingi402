import {
  GAIAN_STELLAR_CHAIN_ID,
  SAMPLE_PH_QRPH_GCASH,
  tamperGaianXdrMemo,
  verifyGaianStellarTx,
  type ExpectedGaianOrder,
} from "@tingi402/middleware";
import { getGaianCorridor } from "@/components/gaian/corridors";
import {
  buildVerifiedReplayPayload,
  getGaianServerClient,
  normalizeUsdcAmount,
} from "@/lib/gaian-server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

interface VerifyXdrBody {
  qrString?: string;
  country?: string;
  usdcAmount?: string | number;
  tamperMemo?: boolean;
  customXdr?: string;
  expectedOrder?: ExpectedGaianOrder;
}

type LiveGaianClient = Extract<ReturnType<typeof getGaianServerClient>, { ok: true }>["client"];

function handleDirectXdrAudit(xdr: string, expected: ExpectedGaianOrder, tamperMemo: boolean) {
  const tamper = tamperMemo ? tamperGaianXdrMemo(xdr, expected.network) : null;
  const candidateXdr = tamper ? tamper.tamperedXdr : xdr;
  const audit = verifyGaianStellarTx(candidateXdr, expected);
  return Response.json(
    { ok: true, mode: "direct-xdr", tamper, audit, candidateXdr },
    { headers: NO_STORE_HEADERS }
  );
}

function normalizeAuditRequest(body: VerifyXdrBody) {
  const country = (body.country?.trim() || "PH").toUpperCase();
  const corridor = getGaianCorridor(country);
  return {
    qrString: (body.qrString?.trim() || corridor.sampleQr || SAMPLE_PH_QRPH_GCASH).trim(),
    country,
    usdcAmount: normalizeUsdcAmount(body.usdcAmount ?? "5.00"),
    tamperMemo: Boolean(body.tamperMemo),
  };
}

function auditReplayBundle(params: { usdcAmount: string; country: string; tamperMemo: boolean }) {
  const replay = buildVerifiedReplayPayload({
    usdcAmount: params.usdcAmount,
    country: params.country,
  });
  const tamper = params.tamperMemo
    ? tamperGaianXdrMemo(replay.unsignedXdr, replay.expectedOrder.network)
    : null;
  const candidateXdr = tamper ? tamper.tamperedXdr : replay.unsignedXdr;
  const audit = verifyGaianStellarTx(candidateXdr, replay.expectedOrder);
  return { replay, tamper, candidateXdr, audit };
}

function buildFallbackSampleQr(country: string) {
  const corridor = getGaianCorridor(country);
  return {
    requestId: "offline-sample-fallback",
    qrInfo: {
      isValid: true,
      encodedString: corridor.sampleQr,
      country: corridor.id,
      qrProvider: corridor.railLabel.toLowerCase(),
      bankBin: corridor.id === "PH" ? "GXCHPHM2" : "",
      accountNumber: corridor.id === "PH" ? "09171234567" : "",
      beneficiaryName: corridor.merchantLabel,
    },
  };
}

function buildFallbackRate(country: string) {
  const corridor = getGaianCorridor(country);
  return {
    requestId: "offline-rate-fallback",
    matched: {
      country: corridor.id,
      fiatCurrency: corridor.currency,
      settlementCurrency: "USDC",
      routeId: corridor.id === "PH" ? 2 : 5,
      exchangeRate: corridor.fallbackRate.toFixed(4),
      capturedAt: new Date().toISOString(),
    },
  };
}

async function resolveQrAndRate(
  client: LiveGaianClient,
  req: ReturnType<typeof normalizeAuditRequest>
) {
  const corridor = getGaianCorridor(req.country);
  const isBuiltInSample = req.qrString === corridor.sampleQr;
  const [parsed, fx] = await Promise.all([
    client
      .parseQr({ qrString: req.qrString, country: req.country })
      .catch((err) => (isBuiltInSample ? buildFallbackSampleQr(req.country) : Promise.reject(err))),
    client
      .getExchangeRate({ country: req.country, settlementCurrency: "USDC" })
      .catch(() => buildFallbackRate(req.country)),
  ]);
  const upstreamDegraded =
    parsed.requestId === "offline-sample-fallback" || fx.requestId === "offline-rate-fallback";
  return { parsed, fx, upstreamDegraded };
}

async function runLiveGaianAudit(client: LiveGaianClient, body: VerifyXdrBody) {
  const req = normalizeAuditRequest(body);
  const { parsed, fx, upstreamDegraded } = await resolveQrAndRate(client, req);
  const corridor = getGaianCorridor(req.country);
  const rateNum = fx.matched ? Number(fx.matched.exchangeRate) : corridor.fallbackRate;
  const fiatAmount = Number((Number(req.usdcAmount) * rateNum).toFixed(2));
  const quoteOutcome = await client.attemptStellarQuote({
    qrString: req.qrString,
    fiatAmount,
    country: req.country,
    userId: process.env.GAIAN_USER_ID?.trim(),
  });
  const { replay, tamper, candidateXdr, audit } = auditReplayBundle(req);

  return {
    ok: true,
    chainId: GAIAN_STELLAR_CHAIN_ID,
    environment: client.environment,
    executionMode: quoteOutcome.liveQuoted ? "live-gaian" : "verified-offline-replay",
    upstreamDegraded,
    qrInfo: parsed.qrInfo,
    parseQrRequestId: parsed.requestId,
    rate: fx.matched,
    rateRequestId: fx.requestId,
    usdcAmount: req.usdcAmount,
    fiatAmount,
    quoteOutcome,
    replayOrder: {
      depositAddress: replay.depositAddress,
      memoText: replay.memoText,
      expiresAtIso: replay.expiresAtIso,
      payer: replay.expectedOrder.expectedPayer,
    },
    tamper,
    candidateXdr,
    audit,
  };
}

export async function POST(req: Request): Promise<Response> {
  const body = (await req.json().catch(() => ({}))) as VerifyXdrBody;
  if (body.customXdr && body.expectedOrder) {
    return handleDirectXdrAudit(body.customXdr, body.expectedOrder, Boolean(body.tamperMemo));
  }
  const loaded = getGaianServerClient();
  if (!loaded.ok) return loaded.response;

  try {
    return Response.json(await runLiveGaianAudit(loaded.client, body), {
      headers: NO_STORE_HEADERS,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return Response.json(
      { ok: false, error: "gaian_verify_failed", message },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }
}
