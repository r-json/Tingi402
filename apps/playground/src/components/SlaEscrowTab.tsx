"use client";

import { useCallback, useState } from "react";
import { EscrowTimelineCard } from "./sla/EscrowTimelineCard";
import { SlaModeSelector } from "./sla/SlaModeSelector";
import { SlaProofCard } from "./sla/SlaProofCard";
import type { SlaDemoOutcome, SlaEscrowDemoResponse } from "./sla/types";

interface SlaEscrowTabProps {
  onEscrowSettled: () => void;
}

async function postSlaEscrowDemo(
  outcome: SlaDemoOutcome,
  batchName: string
): Promise<SlaEscrowDemoResponse> {
  const res = await fetch("/api/demo/sla-escrow", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ outcome, batchName }),
  });
  const data = (await res.json()) as SlaEscrowDemoResponse;
  if (!res.ok || !data.ok) {
    throw new Error(data.message || `SLA Escrow demo failed (HTTP ${res.status})`);
  }
  return data;
}

export function SlaEscrowTab({ onEscrowSettled }: SlaEscrowTabProps) {
  const [outcome, setOutcome] = useState<SlaDemoOutcome>("healthy");
  const [batchName, setBatchName] = useState("PH-BIR-Q4-Receipts-Batch");
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SlaEscrowDemoResponse | null>(null);

  const handleRun = useCallback(async () => {
    setRunning(true);
    setError(null);
    try {
      setResult(await postSlaEscrowDemo(outcome, batchName));
      onEscrowSettled();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setRunning(false);
    }
  }, [batchName, onEscrowSettled, outcome]);

  return (
    <div className="space-y-5">
      <SlaModeSelector
        outcome={outcome}
        onSelectOutcome={setOutcome}
        batchName={batchName}
        onChangeBatchName={setBatchName}
        running={running}
        error={error}
        onRun={handleRun}
      />
      {result && <SlaProofCard result={result} />}
      {result && <EscrowTimelineCard result={result} />}
    </div>
  );
}
