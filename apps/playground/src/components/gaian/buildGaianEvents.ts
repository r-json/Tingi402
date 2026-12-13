import type { WorkbenchEventItem } from "../console/types";
import type { GaianRateUi, GaianVerifyResponse } from "./types";

function buildIdleCashoutEvents(
  usdcAmount: string,
  liveRate: GaianRateUi | null
): WorkbenchEventItem[] {
  const rateNum = liveRate ? Number(liveRate.exchangeRate) : NaN;
  const estPhp = Number.isFinite(rateNum)
    ? `₱${(Number(usdcAmount || "5") * rateNum).toFixed(2)}`
    : "₱317.57";

  return [
    {
      id: "gaian-idle-1",
      badge: "Quote Ready",
      tone: "neutral",
      tokens: [
        { text: "Payout preview" },
        { text: `$${Number(usdcAmount || 0).toFixed(2)} USDC`, pill: true },
        { text: "to" },
        { text: estPhp, pill: true },
        { text: "via" },
        { text: "QRPh / GCash", pill: true },
      ],
      meta: "Click Test Clean Withdrawal or Simulate Hacker Attack on the left",
    },
  ];
}

function buildAuditVerdictEvent(result: GaianVerifyResponse): WorkbenchEventItem {
  const safe = Boolean(result.audit?.ok);
  const tamperedMemo = result.tamper?.tamperedMemo;
  return {
    id: "gaian-audit-verdict",
    badge: safe ? "Safe (6/6)" : "Blocked",
    tone: safe ? "emerald" : "rose",
    tokens: safe
      ? [
          { text: "All" },
          { text: "6 Safety Checks", pill: true },
          { text: "passed for" },
          { text: `$${result.usdcAmount ?? "5.00"} USDC`, pill: true },
        ]
      : [
          { text: "Blocked tampered payout" },
          { text: tamperedMemo || "Order ID Mismatch", pill: true },
          { text: "by" },
          { text: "6-Point Safety Check", pill: true },
        ],
    meta: safe
      ? "Safe to confirm in wallet — zero fields altered"
      : "Transfer stopped before signing — your funds stayed safe",
  };
}

function buildResultEvents(result: GaianVerifyResponse): WorkbenchEventItem[] {
  const items: WorkbenchEventItem[] = [];
  if (result.qrInfo) {
    items.push({
      id: "gaian-qr-parsed",
      badge: "QR Verified",
      tone: "emerald",
      tokens: [
        { text: "Parsed" },
        { text: result.qrInfo.qrProvider.toUpperCase(), pill: true },
        { text: "account" },
        { text: result.qrInfo.accountNumber, pill: true },
      ],
      meta: `Live Gaian v2 quote (${result.qrInfo.country})`,
    });
  }
  if (result.audit) items.push(buildAuditVerdictEvent(result));
  return items;
}

export function buildGaianWorkbenchEvents(params: {
  usdcAmount: string;
  liveRate: GaianRateUi | null;
  busyMode: "verify" | "tamper" | null;
  result: GaianVerifyResponse | null;
}): WorkbenchEventItem[] {
  if (params.busyMode) {
    const isTamper = params.busyMode === "tamper";
    return [
      {
        id: "gaian-busy",
        badge: isTamper ? "Testing Attack" : "Checking",
        tone: "amber",
        tokens: [
          { text: isTamper ? "Simulating 1-char Order ID swap on" : "Inspecting 6 rules for" },
          { text: `$${params.usdcAmount} USDC`, pill: true },
        ],
      },
    ];
  }
  if (!params.result) return buildIdleCashoutEvents(params.usdcAmount, params.liveRate);
  return buildResultEvents(params.result);
}
