import type { WorkbenchEventItem } from "../console/types";
import { formatCorridorFiat, getGaianCorridor, type GaianCorridorId } from "./corridors";
import type { GaianRateUi, GaianVerifyResponse } from "./types";

function buildIdleCashoutEvents(
  country: GaianCorridorId,
  usdcAmount: string,
  liveRate: GaianRateUi | null
): WorkbenchEventItem[] {
  const corridor = getGaianCorridor(country);
  const rateNum = liveRate ? Number(liveRate.exchangeRate) : corridor.fallbackRate;
  const safeRate = Number.isFinite(rateNum) ? rateNum : corridor.fallbackRate;
  const estFiat = formatCorridorFiat(Number(usdcAmount || "5") * safeRate, corridor);

  return [
    {
      id: "gaian-idle-1",
      badge: "Quote Ready",
      tone: "neutral",
      tokens: [
        { text: "Payout preview" },
        { text: `$${Number(usdcAmount || 0).toFixed(2)} USDC`, pill: true },
        { text: "to" },
        { text: estFiat, pill: true },
        { text: "via" },
        { text: corridor.railLabel, pill: true },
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

function buildResultEvents(
  country: GaianCorridorId,
  result: GaianVerifyResponse
): WorkbenchEventItem[] {
  const corridor = getGaianCorridor(country);
  const items: WorkbenchEventItem[] = [];
  if (result.qrInfo) {
    const provider =
      result.qrInfo.qrProvider && result.qrInfo.qrProvider !== "unknown"
        ? result.qrInfo.qrProvider.toUpperCase()
        : corridor.railLabel;
    const targetLabel = result.qrInfo.accountNumber || corridor.cityLabel;
    items.push({
      id: "gaian-qr-parsed",
      badge: "QR Verified",
      tone: "emerald",
      tokens: [
        { text: "Parsed" },
        { text: provider, pill: true },
        { text: "for" },
        { text: targetLabel, pill: true },
      ],
      meta: `Live Gaian v2 quote (${result.qrInfo.country || corridor.id})`,
    });
  }
  if (result.audit) items.push(buildAuditVerdictEvent(result));
  return items;
}

export function buildGaianWorkbenchEvents(params: {
  country: GaianCorridorId;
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
          { text: `$${params.usdcAmount} USDC (${params.country})`, pill: true },
        ],
      },
    ];
  }
  if (!params.result)
    return buildIdleCashoutEvents(params.country, params.usdcAmount, params.liveRate);
  return buildResultEvents(params.country, params.result);
}
