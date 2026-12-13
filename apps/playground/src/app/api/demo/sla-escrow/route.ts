import { runLiveSlaEscrowDemo, type SlaScenarioOutcome } from "@/lib/sla-escrow-runner";
import { resolvePublicOrigin } from "@/lib/tingi-server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request): Promise<Response> {
  const body = (await req.json().catch(() => ({}))) as {
    outcome?: string;
    batchName?: string;
  };
  const outcome: SlaScenarioOutcome = body.outcome === "crash" ? "crash" : "healthy";
  const batchName = body.batchName?.trim() || "PH-BIR-Q4-Receipts-Batch";

  return runLiveSlaEscrowDemo({
    requestOrigin: resolvePublicOrigin(req),
    outcome,
    batchName,
  });
}
