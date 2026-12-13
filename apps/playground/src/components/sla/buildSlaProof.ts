import type { RawProofBundle } from "../console/types";
import type { SlaEscrowDemoResponse } from "./types";

export function buildSlaProofBundle(result: SlaEscrowDemoResponse | null): RawProofBundle | null {
  if (!result) return null;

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
    summary: `Trustless Work Soroban escrow ${result.contractId.slice(0, 8)}... finalized in ${(result.elapsedMs / 1000).toFixed(1)}s.`,
    sections: [
      {
        id: "sla-contract",
        title: "Escrow Contract & SLA Metadata",
        badge: result.apiResult.slaStatus,
        content: JSON.stringify(contractMeta, null, 2),
        defaultOpen: true,
      },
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
    ],
  };
}
