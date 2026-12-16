import type { RawProofBundle, RawProofHeaderBadge, RawProofSection } from "../console/types";
import type { ProviderReliabilityUiStats, SlaEscrowDemoResponse } from "./types";

function buildReliabilityHeaderBadge(
  reliability: ProviderReliabilityUiStats | null
): RawProofHeaderBadge | undefined {
  if (!reliability?.configured) return undefined;
  return {
    label: `On-Chain Provider Reliability: ${reliability.reliabilityPercent}`,
    detail: `${reliability.releasedCount} Released · ${reliability.refundedCount} Refunded · $${reliability.totalVolumeUsdc} USDC`,
    href: reliability.contractExplorerUrl ?? undefined,
    linkText: "Verified on Soroban",
  };
}

function buildContractMetaSection(result: SlaEscrowDemoResponse): RawProofSection {
  const contractMeta = {
    contractId: result.contractId,
    escrowViewerUrl: result.escrowViewerUrl,
    outcome: result.outcome,
    amountUsd: result.amountUsd,
    slaStatus: result.apiResult.slaStatus,
    httpStatus: result.apiResult.httpStatus,
    outputSha256: result.apiResult.outputSha256,
    elapsedMs: result.elapsedMs,
  };
  return {
    id: "sla-contract",
    title: "Escrow Contract & SLA Metadata",
    badge: result.apiResult.slaStatus,
    content: JSON.stringify(contractMeta, null, 2),
    defaultOpen: true,
  };
}

function buildAttestationSection(result: SlaEscrowDemoResponse): RawProofSection | null {
  if (!result.registryAttestation) return null;
  return {
    id: "sla-registry-attestation",
    title: "TingiSlaRegistry Soroban Attestation",
    badge: result.registryAttestation.anchored
      ? `${result.registryAttestation.outcome} · On-Chain`
      : "Not Anchored",
    content: JSON.stringify(result.registryAttestation, null, 2),
    defaultOpen: true,
  };
}

function buildResultSections(result: SlaEscrowDemoResponse): RawProofSection[] {
  const attestation = buildAttestationSection(result);
  return [
    buildContractMetaSection(result),
    ...(attestation ? [attestation] : []),
    {
      id: "sla-api-body",
      title: "Protected Endpoint Response JSON",
      badge: `HTTP ${result.apiResult.httpStatus}`,
      content: JSON.stringify(result.apiResult.body, null, 2),
    },
    {
      id: "sla-steps",
      title: "On-Chain Transition Hashes",
      badge: `${result.steps.length} txs`,
      content: JSON.stringify(result.steps, null, 2),
    },
  ];
}

export function buildSlaProofBundle(
  result: SlaEscrowDemoResponse | null,
  reliability: ProviderReliabilityUiStats | null = null
): RawProofBundle | null {
  const activeStats = result?.registryAttestation?.stats ?? reliability;
  const headerBadge = buildReliabilityHeaderBadge(activeStats);

  if (!result) {
    if (!headerBadge) return null;
    return {
      summary: "Live Soroban reliability metrics loaded from TingiSlaRegistry.",
      headerBadge,
      sections: [],
    };
  }

  return {
    summary: `Trustless Work Soroban escrow ${result.contractId.slice(0, 8)}... finalized in ${(result.elapsedMs / 1000).toFixed(1)}s.`,
    headerBadge,
    sections: buildResultSections(result),
  };
}
