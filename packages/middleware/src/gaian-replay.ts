import {
  Account,
  Asset,
  BASE_FEE,
  Memo,
  MemoText,
  Operation,
  Transaction,
  TransactionBuilder,
  type xdr,
} from "@stellar/stellar-sdk";
import {
  STELLAR_NETWORK_PASSPHRASES,
  STELLAR_PUBNET_USDC_ISSUER,
  STELLAR_TESTNET_USDC_ISSUER,
  type Tingi402Network,
} from "./types.js";

export const GAIAN_STELLAR_CHAIN_ID = 148;
export const SAMPLE_PH_QRPH_GCASH =
  "00020101021127580012com.p2pqrpay0111GXCHPHM2XXX0208999644030411091712345675204601653036085802PH5917TINGI402 DEV SHOP6006TAGUIG63040BF7";

export type GaianCheckName =
  | "payerMatch"
  | "depositAddressMatch"
  | "assetMatch"
  | "amountExact"
  | "memoTextMatch"
  | "notExpired";

export interface GaianCheckResult {
  passed: boolean;
  label: string;
  expected: string;
  actual: string;
  detail: string;
}

export interface ExpectedGaianOrder {
  expectedPayer: string;
  expectedDepositAddress: string;
  expectedAssetCode: "USDC" | "XLM";
  expectedAssetIssuer?: string;
  expectedAmount: string;
  expectedMemoText: string;
  network?: Tingi402Network;
  nowEpochSec?: number;
  maxOrderExpiresAtSec?: number;
  /** Hard cap on classic transaction inclusion fee in stroops (defaults to 1_000_000 = 0.1 XLM). */
  maxFeeStroops?: bigint | number | string;
  /** Required sendMax bound for cross-asset pathPaymentStrictReceive orders. */
  maxPathSendAmount?: string;
}

export interface GaianXdrAuditResult {
  ok: boolean;
  networkPassphrase: string;
  txHash: string | null;
  operationCount: number;
  operationType: string | null;
  checks: Record<GaianCheckName, GaianCheckResult>;
  failures: GaianCheckName[];
  summary: string;
}

export interface BuildReplayGaianXdrParams {
  payer: string;
  depositAddress: string;
  assetCode: "USDC" | "XLM";
  assetIssuer?: string;
  amount: string;
  memoText: string;
  network?: Tingi402Network;
  sequence?: string;
  fee?: string;
  minTimeSec?: number;
  maxTimeSec?: number;
  operationMode?: "payment" | "pathPaymentStrictSend" | "pathPaymentStrictReceive";
  pathSendMax?: string;
}

const AMOUNT_RE = /^(\d+)(?:\.(\d{1,7}))?$/;
export const DEFAULT_MAX_FEE_STROOPS = 1_000_000n;

export function parseAmountToStroops(raw: string): bigint | null {
  const match = AMOUNT_RE.exec(raw.trim());
  if (!match) return null;
  const whole = BigInt(match[1]!);
  const frac = BigInt((match[2] ?? "").padEnd(7, "0"));
  const total = whole * 10_000_000n + frac;
  return total > 0n ? total : null;
}

export function validateGaianTxFee(
  txFeeRaw: string,
  maxFeeOpt?: bigint | number | string
): { feeOk: boolean; txFee: bigint; maxFee: bigint } {
  const maxFee = maxFeeOpt !== undefined ? BigInt(maxFeeOpt) : DEFAULT_MAX_FEE_STROOPS;
  const txFee = BigInt(txFeeRaw);
  return { feeOk: txFee > 0n && txFee <= maxFee, txFee, maxFee };
}

export function validatePathSendMax(params: {
  opType: string;
  sendAsset?: Asset;
  sendMax?: string;
  expected: ExpectedGaianOrder;
  expStroops: bigint;
  target: Asset;
}): string | null {
  if (params.opType !== "pathPaymentStrictReceive") return null;
  const sendMaxStroops = params.sendMax ? parseAmountToStroops(params.sendMax) : null;
  if (sendMaxStroops === null) return "Invalid pathPaymentStrictReceive sendMax.";
  if (params.sendAsset?.equals(params.target)) {
    return sendMaxStroops <= params.expStroops
      ? null
      : `Same-asset sendMax (${params.sendMax}) exceeds order amount (${params.expected.expectedAmount}).`;
  }
  const cap = params.expected.maxPathSendAmount
    ? parseAmountToStroops(params.expected.maxPathSendAmount)
    : null;
  if (cap === null || sendMaxStroops > cap) {
    return `Cross-asset path sendMax (${params.sendMax}) exceeds maxPathSendAmount bound.`;
  }
  return null;
}

export function buildFailedDecodeAuditResult(
  passphrase: string,
  reason: string
): GaianXdrAuditResult {
  const fail = (label: string): GaianCheckResult => ({
    passed: false,
    label,
    expected: "Valid Stellar Transaction XDR",
    actual: "Unparseable / unsupported envelope",
    detail: reason,
  });
  const checks: Record<GaianCheckName, GaianCheckResult> = {
    payerMatch: fail("Payer Match"),
    depositAddressMatch: fail("Deposit Address Match"),
    assetMatch: fail("Asset Match"),
    amountExact: fail("Amount Exact"),
    memoTextMatch: fail("MEMO_TEXT Match"),
    notExpired: fail("Not Expired"),
  };
  return {
    ok: false,
    networkPassphrase: passphrase,
    txHash: null,
    operationCount: 0,
    operationType: null,
    checks,
    failures: Object.keys(checks) as GaianCheckName[],
    summary: `BLOCKED (blind-signing prevented): ${reason}`,
  };
}

export function formatAmountAuditDetail(params: {
  passed: boolean;
  feeOk: boolean;
  actStroops: bigint | null;
  txFee: bigint;
  maxFee: bigint;
  sendMaxErr: string | null;
}): string {
  if (params.passed) {
    return `Exact 7-decimal match (${params.actStroops} stroops; fee ${params.txFee} stroops).`;
  }
  if (!params.feeOk) {
    return `Excessive transaction fee (${params.txFee} stroops > cap ${params.maxFee} stroops — blocks fee burn).`;
  }
  return (
    params.sendMaxErr ?? "Payment amount differs from order quote (1-stroop strict tolerance)."
  );
}

function defaultUsdcIssuer(network: Tingi402Network): string {
  return network === "stellar:pubnet" ? STELLAR_PUBNET_USDC_ISSUER : STELLAR_TESTNET_USDC_ISSUER;
}

function buildReplayOp(params: BuildReplayGaianXdrParams, asset: Asset): xdr.Operation {
  if (params.operationMode === "pathPaymentStrictSend") {
    return Operation.pathPaymentStrictSend({
      sendAsset: asset,
      sendAmount: params.amount,
      destination: params.depositAddress,
      destAsset: Asset.native(),
      destMin: "0.0000001",
    });
  }
  if (params.operationMode === "pathPaymentStrictReceive") {
    return Operation.pathPaymentStrictReceive({
      sendAsset: Asset.native(),
      sendMax: params.pathSendMax ?? "500.0000000",
      destination: params.depositAddress,
      destAsset: asset,
      destAmount: params.amount,
    });
  }
  return Operation.payment({ destination: params.depositAddress, asset, amount: params.amount });
}

export function buildReplayGaianStellarXdr(params: BuildReplayGaianXdrParams): string {
  const network: Tingi402Network = params.network ?? "stellar:testnet";
  const passphrase = STELLAR_NETWORK_PASSPHRASES[network];
  const asset =
    params.assetCode === "XLM"
      ? Asset.native()
      : new Asset("USDC", params.assetIssuer ?? defaultUsdcIssuer(network));
  const nowSec = Math.floor(Date.now() / 1000);
  const minTime = params.minTimeSec ?? nowSec - 10;
  const maxTime = params.maxTimeSec ?? nowSec + 180;

  const tx = new TransactionBuilder(new Account(params.payer, params.sequence ?? "100"), {
    fee: params.fee ?? BASE_FEE,
    networkPassphrase: passphrase,
    timebounds: { minTime, maxTime },
  })
    .addOperation(buildReplayOp(params, asset))
    .addMemo(Memo.text(params.memoText))
    .build();

  return tx.toXDR();
}

export function tamperGaianXdrMemo(
  xdrBase64: string,
  network: Tingi402Network = "stellar:testnet"
): { tamperedXdr: string; originalMemo: string; tamperedMemo: string } {
  const passphrase = STELLAR_NETWORK_PASSPHRASES[network];
  const parsed = TransactionBuilder.fromXDR(xdrBase64.trim(), passphrase);
  if (!(parsed instanceof Transaction)) {
    throw new Error("Expected a classic Stellar Transaction XDR.");
  }

  const rawMemo = parsed.memo.type === MemoText ? parsed.memo.value : "";
  const originalMemo =
    rawMemo instanceof Uint8Array ? Buffer.from(rawMemo).toString("utf8") : String(rawMemo ?? "");
  const lastChar = originalMemo.slice(-1);
  const mutatedChar = lastChar === "X" ? "Z" : "X";
  const tamperedMemo = originalMemo ? `${originalMemo.slice(0, -1)}${mutatedChar}` : "TAMPERED";

  const cloned = TransactionBuilder.cloneFrom(parsed, {
    fee: parsed.fee,
    memo: Memo.text(tamperedMemo),
    timebounds: parsed.timeBounds,
  }).build();

  return {
    tamperedXdr: cloned.toXDR(),
    originalMemo,
    tamperedMemo,
  };
}
