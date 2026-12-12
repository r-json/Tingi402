import { Keypair } from "@stellar/stellar-sdk";
import {
  buildReplayGaianStellarXdr,
  createTingiGaianClient,
  STELLAR_TESTNET_USDC_ISSUER,
  type ExpectedGaianOrder,
} from "@tingi402/middleware";
import { getDemoClientPublicKey, getPlaygroundServerConfig } from "./tingi-server";

// Deterministic Testnet shared deposit address used strictly in Verified Offline Replay Mode
const REPLAY_SHARED_DEPOSIT_ADDRESS = Keypair.fromRawEd25519Seed(
  Buffer.from("tingi402-gaian-replay-deposit-v1")
).publicKey();

export function getGaianServerClient() {
  const apiKey = process.env.GAIAN_API_KEY?.trim();
  const secretKey = process.env.GAIAN_API_SECRET?.trim();
  if (!apiKey || !secretKey) {
    return {
      ok: false as const,
      response: Response.json(
        {
          ok: false,
          error: "gaian_not_configured",
          message: "Set GAIAN_API_KEY and GAIAN_API_SECRET in .env to call live Gaian v2.",
        },
        { status: 503 }
      ),
    };
  }
  const envRaw = process.env.GAIAN_ENVIRONMENT?.trim();
  const environment = envRaw === "sandbox" ? ("sandbox" as const) : ("production" as const);
  return { ok: true as const, client: createTingiGaianClient({ apiKey, secretKey, environment }) };
}

export function normalizeUsdcAmount(raw: unknown): string {
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0 || num > 100_000) return "5.00";
  return num.toFixed(2);
}

function buildExpectedOrder(params: {
  payer: string;
  usdcAmount: string;
  memoText: string;
  nowSec: number;
  maxTimeSec: number;
  network: ReturnType<typeof getPlaygroundServerConfig>["network"];
}): ExpectedGaianOrder {
  return {
    expectedPayer: params.payer,
    expectedDepositAddress: REPLAY_SHARED_DEPOSIT_ADDRESS,
    expectedAssetCode: "USDC",
    expectedAssetIssuer: STELLAR_TESTNET_USDC_ISSUER,
    expectedAmount: params.usdcAmount,
    expectedMemoText: params.memoText,
    network: params.network,
    nowEpochSec: params.nowSec,
    maxOrderExpiresAtSec: params.maxTimeSec,
  };
}

export function buildVerifiedReplayPayload(params: { usdcAmount: string; country: string }) {
  const cfg = getPlaygroundServerConfig();
  const payer = cfg.payTo || getDemoClientPublicKey() || REPLAY_SHARED_DEPOSIT_ADDRESS;
  const nowSec = Math.floor(Date.now() / 1000);
  const maxTimeSec = nowSec + 180;
  const memoText = `GAIAN-${params.country}-${String(nowSec).slice(-6)}`;
  const expectedOrder = buildExpectedOrder({
    payer,
    usdcAmount: params.usdcAmount,
    memoText,
    nowSec,
    maxTimeSec,
    network: cfg.network,
  });
  const unsignedXdr = buildReplayGaianStellarXdr({
    payer,
    depositAddress: REPLAY_SHARED_DEPOSIT_ADDRESS,
    assetCode: "USDC",
    assetIssuer: STELLAR_TESTNET_USDC_ISSUER,
    amount: params.usdcAmount,
    memoText,
    network: cfg.network,
    minTimeSec: nowSec - 10,
    maxTimeSec,
  });
  return {
    unsignedXdr,
    expectedOrder,
    depositAddress: REPLAY_SHARED_DEPOSIT_ADDRESS,
    memoText,
    expiresAtIso: new Date(maxTimeSec * 1000).toISOString(),
  };
}
