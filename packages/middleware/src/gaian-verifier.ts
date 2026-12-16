import { Asset, MemoText, Transaction, TransactionBuilder } from "@stellar/stellar-sdk";
import {
  buildFailedDecodeAuditResult,
  buildReplayGaianStellarXdr,
  formatAmountAuditDetail,
  GAIAN_STELLAR_CHAIN_ID,
  parseAmountToStroops,
  SAMPLE_PH_QRPH_GCASH,
  tamperGaianXdrMemo,
  validateGaianTxFee,
  validatePathSendMax,
  type BuildReplayGaianXdrParams,
  type ExpectedGaianOrder,
  type GaianCheckName,
  type GaianCheckResult,
  type GaianXdrAuditResult,
} from "./gaian-replay.js";
import {
  STELLAR_NETWORK_PASSPHRASES,
  STELLAR_PUBNET_USDC_ISSUER,
  STELLAR_TESTNET_USDC_ISSUER,
  type Tingi402Network,
} from "./types.js";

export {
  buildReplayGaianStellarXdr,
  GAIAN_STELLAR_CHAIN_ID,
  parseAmountToStroops,
  SAMPLE_PH_QRPH_GCASH,
  tamperGaianXdrMemo,
  type BuildReplayGaianXdrParams,
  type ExpectedGaianOrder,
  type GaianCheckName,
  type GaianCheckResult,
  type GaianXdrAuditResult,
};

interface ParsedOpDetails {
  type: string;
  source?: string;
  destination: string | null;
  asset: Asset | null;
  amount: string | null;
  sendAsset?: Asset;
  sendMax?: string;
}

function defaultUsdcIssuer(network: Tingi402Network): string {
  return network === "stellar:pubnet" ? STELLAR_PUBNET_USDC_ISSUER : STELLAR_TESTNET_USDC_ISSUER;
}

function formatAsset(asset: Asset | null): string {
  if (!asset) return "(none)";
  return asset.isNative() ? "XLM (native)" : `${asset.getCode()}:${asset.getIssuer()}`;
}

function buildExpectedAsset(expected: ExpectedGaianOrder, network: Tingi402Network): Asset {
  if (expected.expectedAssetCode === "XLM") return Asset.native();
  return new Asset("USDC", expected.expectedAssetIssuer ?? defaultUsdcIssuer(network));
}

function extractOpDetails(op: Transaction["operations"][number] | undefined): ParsedOpDetails {
  if (!op) return { type: "none", destination: null, asset: null, amount: null };
  if (op.type === "payment") {
    return {
      type: op.type,
      source: op.source,
      destination: op.destination,
      asset: op.asset,
      amount: op.amount,
    };
  }
  if (op.type === "pathPaymentStrictSend") {
    return {
      type: op.type,
      source: op.source,
      destination: op.destination,
      asset: op.sendAsset,
      amount: op.sendAmount,
    };
  }
  if (op.type === "pathPaymentStrictReceive") {
    return {
      type: op.type,
      source: op.source,
      destination: op.destination,
      asset: op.destAsset,
      amount: op.destAmount,
      sendAsset: op.sendAsset,
      sendMax: op.sendMax,
    };
  }
  return { type: op.type, source: op.source, destination: null, asset: null, amount: null };
}

function checkPayer(
  tx: Transaction,
  opSource: string | undefined,
  expected: ExpectedGaianOrder
): GaianCheckResult {
  const passed =
    tx.source === expected.expectedPayer && (!opSource || opSource === expected.expectedPayer);
  return {
    passed,
    label: "Payer Match",
    expected: expected.expectedPayer,
    actual: opSource ? `${tx.source} (op.source=${opSource})` : tx.source,
    detail: passed
      ? "Transaction source and operation source match expected payer."
      : "Transaction source or operation-level source does not match expected payer.",
  };
}

function checkDeposit(
  tx: Transaction,
  op: ParsedOpDetails,
  expected: ExpectedGaianOrder
): GaianCheckResult {
  const singleOp = tx.operations.length === 1;
  const passed = singleOp && op.destination === expected.expectedDepositAddress;
  return {
    passed,
    label: "Deposit Address Match",
    expected: expected.expectedDepositAddress,
    actual: singleOp
      ? (op.destination ?? `(unsupported op: ${op.type})`)
      : `${tx.operations.length} operations (multi-op rejected)`,
    detail: passed
      ? `Single ${op.type} operation targets Gaian shared deposit address.`
      : singleOp
        ? "Destination does not match expected Gaian deposit address."
        : `Rejected multi-operation envelope (${tx.operations.length} ops; exactly 1 allowed).`,
  };
}

function checkAsset(
  op: ParsedOpDetails,
  expected: ExpectedGaianOrder,
  network: Tingi402Network
): GaianCheckResult {
  const target = buildExpectedAsset(expected, network);
  const passed = Boolean(op.asset && op.asset.equals(target));
  return {
    passed,
    label: "Asset Match",
    expected: formatAsset(target),
    actual: formatAsset(op.asset),
    detail: passed
      ? "Asset code and issuer exactly match expected settlement token."
      : "Asset code or issuer mismatch (blocks spoofed token issuers).",
  };
}

function checkAmount(params: {
  tx: Transaction;
  op: ParsedOpDetails;
  expected: ExpectedGaianOrder;
  target: Asset;
}): GaianCheckResult {
  const { tx, op, expected, target } = params;
  const expStroops = parseAmountToStroops(expected.expectedAmount);
  const actStroops = op.amount ? parseAmountToStroops(op.amount) : null;
  const { feeOk, txFee, maxFee } = validateGaianTxFee(tx.fee, expected.maxFeeStroops);
  const exactOk = expStroops !== null && actStroops === expStroops;
  const sendMaxErr = exactOk
    ? validatePathSendMax({
        opType: op.type,
        sendAsset: op.sendAsset,
        sendMax: op.sendMax,
        expected,
        expStroops,
        target,
      })
    : null;
  const passed = exactOk && feeOk && sendMaxErr === null;
  const amountLabel = op.amount ?? "(missing)";
  return {
    passed,
    label: "Amount Exact",
    expected: expected.expectedAmount,
    actual: feeOk ? amountLabel : `${amountLabel} (fee=${txFee} stroops)`,
    detail: formatAmountAuditDetail({ passed, feeOk, actStroops, txFee, maxFee, sendMaxErr }),
  };
}

function decodeMemoText(tx: Transaction): string {
  if (tx.memo.type !== MemoText) return "";
  const val = tx.memo.value;
  if (val instanceof Uint8Array) return Buffer.from(val).toString("utf8");
  return String(val ?? "");
}

function checkMemo(tx: Transaction, expected: ExpectedGaianOrder): GaianCheckResult {
  const isText = tx.memo.type === MemoText;
  const memoVal = decodeMemoText(tx);
  const passed = isText && memoVal === expected.expectedMemoText;
  return {
    passed,
    label: "MEMO_TEXT Match",
    expected: expected.expectedMemoText,
    actual: isText ? memoVal : `(memo type: ${tx.memo.type})`,
    detail: passed
      ? "MEMO_TEXT matches order reconciliation memo byte-for-byte."
      : "Missing, wrong type, or tampered MEMO_TEXT — refusing to sign.",
  };
}

function describeTimeboundsFailure(params: {
  hasBounded: boolean;
  nowSec: bigint;
  minTime: bigint;
  maxTime: bigint;
}): string {
  if (!params.hasBounded) return "Missing or unbounded timeBounds (maxTime=0 rejected).";
  if (params.minTime > params.maxTime) return "Inverted timeBounds (minTime > maxTime rejected).";
  if (params.nowSec > params.maxTime) {
    return `Order transaction expired ${(params.nowSec - params.maxTime).toString()}s ago.`;
  }
  if (params.nowSec < params.minTime) {
    return `Transaction not valid yet (minTime is ${(params.minTime - params.nowSec).toString()}s ahead).`;
  }
  return "Transaction expiry exceeds Gaian order expiry cap.";
}

function evaluateTimeWindow(tx: Transaction, expected: ExpectedGaianOrder) {
  const nowSec = BigInt(expected.nowEpochSec ?? Math.floor(Date.now() / 1000));
  const tb = tx.timeBounds;
  const minTime = tb ? BigInt(tb.minTime) : 0n;
  const maxTime = tb ? BigInt(tb.maxTime) : 0n;
  const hasBounded = Boolean(tb && maxTime > 0n);
  const capOk =
    expected.maxOrderExpiresAtSec === undefined || maxTime <= BigInt(expected.maxOrderExpiresAtSec);
  const passed =
    hasBounded && minTime <= maxTime && nowSec >= minTime && nowSec <= maxTime && capOk;
  return { nowSec, tb, minTime, maxTime, hasBounded, passed };
}

function checkTimebounds(tx: Transaction, expected: ExpectedGaianOrder): GaianCheckResult {
  const w = evaluateTimeWindow(tx, expected);
  const capSuffix = expected.maxOrderExpiresAtSec ? ` <= ${expected.maxOrderExpiresAtSec}` : "";
  return {
    passed: w.passed,
    label: "Not Expired",
    expected: `minTime <= ${w.nowSec.toString()} <= maxTime${capSuffix}`,
    actual: w.tb
      ? `minTime=${w.minTime.toString()}, maxTime=${w.maxTime.toString()}`
      : "(no timeBounds)",
    detail: w.passed
      ? `Valid bounded window (${(w.maxTime - w.nowSec).toString()}s remaining before expiry).`
      : describeTimeboundsFailure(w),
  };
}

function evaluateAllSixChecks(
  parsed: Transaction,
  expected: ExpectedGaianOrder,
  network: Tingi402Network
): { op: ParsedOpDetails; checks: Record<GaianCheckName, GaianCheckResult> } {
  const op = extractOpDetails(parsed.operations[0]);
  const target = buildExpectedAsset(expected, network);
  return {
    op,
    checks: {
      payerMatch: checkPayer(parsed, op.source, expected),
      depositAddressMatch: checkDeposit(parsed, op, expected),
      assetMatch: checkAsset(op, expected, network),
      amountExact: checkAmount({ tx: parsed, op, expected, target }),
      memoTextMatch: checkMemo(parsed, expected),
      notExpired: checkTimebounds(parsed, expected),
    },
  };
}

/**
 * Hard Security Rule: NEVER blind-sign a Stellar deposit XDR returned by Gaian v2.
 * Decodes the XDR and verifies all 6 mandatory invariants before allowing any signature.
 */
export function verifyGaianStellarTx(
  xdrBase64: string,
  expected: ExpectedGaianOrder
): GaianXdrAuditResult {
  const network: Tingi402Network = expected.network ?? "stellar:testnet";
  const passphrase = STELLAR_NETWORK_PASSPHRASES[network];

  let parsed: ReturnType<typeof TransactionBuilder.fromXDR>;
  try {
    parsed = TransactionBuilder.fromXDR(xdrBase64.trim(), passphrase);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return buildFailedDecodeAuditResult(passphrase, `Invalid Stellar XDR envelope: ${msg}`);
  }
  if (!(parsed instanceof Transaction)) {
    return buildFailedDecodeAuditResult(
      passphrase,
      "FeeBump outer envelope rejected; classic Tx required."
    );
  }

  const { op, checks } = evaluateAllSixChecks(parsed, expected, network);
  const failures = (Object.keys(checks) as GaianCheckName[]).filter((k) => !checks[k].passed);
  const ok = failures.length === 0;

  return {
    ok,
    networkPassphrase: passphrase,
    txHash: Buffer.from(parsed.hash()).toString("hex"),
    operationCount: parsed.operations.length,
    operationType: op.type,
    checks,
    failures,
    summary: ok
      ? "ALL 6 SECURITY CHECKS PASSED — Safe to sign."
      : `BLOCKED (${failures.length}/6 checks failed): ${failures.join(", ")}`,
  };
}
