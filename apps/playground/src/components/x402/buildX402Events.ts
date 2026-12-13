import type { WorkbenchEventItem } from "../console/types";
import type { PaidExecutionState, Probe402State, X402Stage } from "./types";

function buildIdleEvents(): WorkbenchEventItem[] {
  return [
    {
      id: "x402-ready",
      badge: "Listening",
      tone: "neutral",
      tokens: [
        { text: "Paywall active on" },
        { text: "POST /api/demo/receipt-ocr", pill: true },
        { text: "at" },
        { text: "$0.01 USDC", pill: true },
      ],
      meta: "Click Pay $0.01 on the left to watch live settlement",
    },
  ];
}

function buildProbeEvent(probe: Probe402State): WorkbenchEventItem {
  return {
    id: "x402-probe",
    badge: `HTTP ${probe.status}`,
    tone: "amber",
    tokens: [
      { text: "Unpaid caller blocked on" },
      { text: "/api/demo/receipt-ocr", pill: true },
      { text: "requiring" },
      { text: "$0.01 USDC", pill: true },
    ],
    meta: "Standard HTTP 402 Payment Required returned automatically",
  };
}

function buildSettledEvents(paid: PaidExecutionState): WorkbenchEventItem[] {
  const merchant = paid.apiResponse?.parsed.merchant ?? "Receipt Parsed";
  const sec = (paid.elapsedMs / 1000).toFixed(2);
  return [
    {
      id: "x402-paid",
      badge: "Paid",
      tone: "emerald",
      tokens: [
        { text: "Settled" },
        { text: "$0.01 USDC", pill: true },
        { text: "in" },
        { text: `${sec}s`, pill: true },
        { text: "with" },
        { text: "$0 gas", pill: true },
      ],
      explorerUrl: paid.settlement.explorerUrl ?? undefined,
    },
    {
      id: "x402-unlocked",
      badge: "200 OK",
      tone: "emerald",
      tokens: [
        { text: "Unlocked" },
        { text: merchant, pill: true },
        { text: "and credited" },
        { text: "+$0.01", pill: true },
      ],
      meta: "Your API balance updated immediately",
    },
  ];
}

export function buildX402WorkbenchEvents(params: {
  stage: X402Stage;
  probeResult: Probe402State | null;
  paidResult: PaidExecutionState | null;
}): WorkbenchEventItem[] {
  const items: WorkbenchEventItem[] = [];
  if (params.probeResult) items.push(buildProbeEvent(params.probeResult));
  if (params.stage === "signing" || params.stage === "settling") {
    items.push({
      id: "x402-inflight",
      badge: "Settling",
      tone: "amber",
      tokens: [
        { text: "Confirming" },
        { text: "$0.01", pill: true },
        { text: "gasless payment on" },
        { text: "Stellar Testnet", pill: true },
      ],
    });
  }
  if (params.paidResult) items.push(...buildSettledEvents(params.paidResult));
  return items.length > 0 ? items : buildIdleEvents();
}
