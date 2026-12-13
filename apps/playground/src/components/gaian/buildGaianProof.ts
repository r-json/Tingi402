import type { RawProofBundle, RawProofSection } from "../console/types";
import type { GaianVerifyResponse } from "./types";

function buildMetadataSection(result: GaianVerifyResponse): RawProofSection {
  return {
    id: "gaian-metadata",
    title: "Gaian v2 ParseQR & FX Quote",
    badge: `chainId ${result.chainId ?? 148}`,
    content: JSON.stringify(
      {
        parseQrRequestId: result.parseQrRequestId,
        qrInfo: result.qrInfo,
        rate: result.rate,
        quoteOutcome: result.quoteOutcome,
        replayOrder: result.replayOrder,
      },
      null,
      2
    ),
    defaultOpen: true,
  };
}

function buildXdrAndAuditSections(result: GaianVerifyResponse): RawProofSection[] {
  const items: RawProofSection[] = [];
  if (result.candidateXdr) {
    const hashPrefix = result.audit?.txHash ? `${result.audit.txHash.slice(0, 8)}...` : "XDR";
    items.push({
      id: "gaian-xdr",
      title: "Candidate Unsigned Stellar XDR (Base64)",
      badge: hashPrefix,
      content: result.candidateXdr,
    });
  }
  if (result.audit) {
    items.push({
      id: "gaian-audit",
      title: "6-Point Anti-Blind-Signing Audit Result",
      badge: result.audit.ok ? "6/6 PASS" : "BLOCKED",
      content: JSON.stringify({ tamper: result.tamper ?? null, audit: result.audit }, null, 2),
    });
  }
  return items;
}

export function buildGaianProofBundle(result: GaianVerifyResponse | null): RawProofBundle | null {
  if (!result) return null;
  const sections = [buildMetadataSection(result), ...buildXdrAndAuditSections(result)];
  const summary = result.audit?.ok
    ? "All 6 Stellar XDR signing invariants verified against live Gaian v2 quote."
    : "Signing policy violation detected — XDR rejected before signing.";
  return { summary, sections };
}
