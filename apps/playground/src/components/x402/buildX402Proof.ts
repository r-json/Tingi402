import type { RawProofBundle, RawProofSection } from "../console/types";
import type { PaidExecutionState, Probe402State } from "./types";

function buildProbeSections(probe: Probe402State | null, hasPaid: boolean): RawProofSection[] {
  if (!probe) return [];
  const items: RawProofSection[] = [
    {
      id: "x402-decoded-402",
      title: "HTTP 402 PAYMENT-REQUIRED (Decoded)",
      badge: `HTTP ${probe.status}`,
      content: JSON.stringify(probe.decodedHeader ?? probe.body, null, 2),
      defaultOpen: !hasPaid,
    },
  ];
  if (probe.rawHeader) {
    items.push({
      id: "x402-raw-402",
      title: "PAYMENT-REQUIRED Header (Base64)",
      badge: `${probe.rawHeader.length}B`,
      content: `PAYMENT-REQUIRED: ${probe.rawHeader}`,
    });
  }
  return items;
}

function buildPaidSections(paid: PaidExecutionState | null): RawProofSection[] {
  if (!paid) return [];
  const items: RawProofSection[] = [];
  if (paid.signatureTrace) {
    items.push({
      id: "x402-sig-trace",
      title: "Soroban SignAuthEntry Trace",
      badge: "0 XLM Gas",
      content: JSON.stringify(paid.signatureTrace, null, 2),
    });
  }
  items.push({
    id: "x402-payment-response",
    title: "HTTP 200 PAYMENT-RESPONSE",
    badge: paid.settlement.txHash ? `${paid.settlement.txHash.slice(0, 8)}...` : "200 OK",
    content: JSON.stringify(paid.settlement.decodedPaymentResponse ?? paid.settlement, null, 2),
    defaultOpen: true,
  });
  if (paid.apiResponse) {
    items.push({
      id: "x402-api-json",
      title: "Unlocked API JSON Payload",
      badge: "application/json",
      content: JSON.stringify(paid.apiResponse, null, 2),
    });
  }
  return items;
}

export function buildX402ProofBundle(
  probe: Probe402State | null,
  paid: PaidExecutionState | null
): RawProofBundle | null {
  const sections = [...buildProbeSections(probe, Boolean(paid)), ...buildPaidSections(paid)];
  if (sections.length === 0) return null;
  const headerBadge = paid?.settlement.explorerUrl
    ? {
        label: "Verified Gasless x402 Settlement (0 XLM Gas)",
        detail: paid.settlement.txHash
          ? `Tx ${paid.settlement.txHash.slice(0, 12)}... · Settled in ${(paid.elapsedMs / 1000).toFixed(2)}s`
          : undefined,
        href: paid.settlement.explorerUrl,
        linkText: "Stellar Expert",
      }
    : undefined;
  const summary = paid
    ? `Settled on Stellar Testnet in ${(paid.elapsedMs / 1000).toFixed(2)}s (0 XLM buyer gas).`
    : "Captured live HTTP 402 Payment Required challenge from /api/demo/receipt-ocr.";
  return { summary, headerBadge, sections };
}
