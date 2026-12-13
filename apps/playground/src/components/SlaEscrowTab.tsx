"use client";

import { ArrowRight, Loader2 } from "lucide-react";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { ModuleWorkspaceLayout } from "./console/ModuleWorkspaceLayout";
import type { RawProofBundle } from "./console/types";
import { buildSlaProofBundle } from "./sla/buildSlaProof";
import { EscrowAuditTrailCard } from "./sla/EscrowAuditTrailCard";
import { EscrowMoneyFlowCard } from "./sla/EscrowMoneyFlowCard";
import { SlaScenarioSelector } from "./sla/SlaScenarioSelector";
import type { SlaDemoOutcome, SlaEscrowDemoResponse } from "./sla/types";
import type { LedgerDeltaEvent } from "./wallet/types";

interface SlaEscrowTabProps {
  onEscrowSettled: (delta: Omit<LedgerDeltaEvent, "id">) => void;
  onProofChange: (proof: RawProofBundle | null) => void;
  onOpenRawProof: () => void;
  inspector: ReactNode;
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

function buildSlaDelta(outcome: SlaDemoOutcome): Omit<LedgerDeltaEvent, "id"> {
  if (outcome === "crash") {
    return { buyerLabel: "+$1.00 Refunded", buyerTone: "emerald" };
  }
  return {
    buyerLabel: "-$1.00",
    buyerTone: "amber",
    sellerLabel: "+$1.00",
    sellerTone: "emerald",
  };
}

function RunEscrowButton({
  outcome,
  running,
  onClick,
}: {
  outcome: SlaDemoOutcome;
  running: boolean;
  onClick: () => void;
}) {
  const label = running
    ? "Executing Escrow..."
    : outcome === "healthy"
      ? "Run Healthy Release ($1.00)"
      : "Simulate 500 Crash & Refund";
  const tone =
    outcome === "healthy"
      ? "bg-[#2563EB] shadow-[0_1px_2px_rgba(37,99,235,0.28),0_8px_20px_-8px_rgba(37,99,235,0.5)] hover:bg-[#1D4ED8]"
      : "bg-[#E11D48] shadow-[0_1px_2px_rgba(225,29,72,0.28),0_8px_20px_-8px_rgba(225,29,72,0.45)] hover:bg-rose-700";

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={running}
      className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition disabled:opacity-50 ${tone}`}
    >
      {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
      {label}
    </button>
  );
}

function useSlaRunner(
  onEscrowSettled: (delta: Omit<LedgerDeltaEvent, "id">) => void,
  onProofChange: (proof: RawProofBundle | null) => void
) {
  const [outcome, setOutcome] = useState<SlaDemoOutcome>("healthy");
  const [batchName, setBatchName] = useState("PH-BIR-Q4-Receipts-Batch");
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SlaEscrowDemoResponse | null>(null);

  useEffect(() => {
    onProofChange(buildSlaProofBundle(result));
  }, [onProofChange, result]);

  const handleRun = useCallback(async () => {
    setRunning(true);
    setError(null);
    setResult(null);
    try {
      const data = await postSlaEscrowDemo(outcome, batchName);
      setResult(data);
      onEscrowSettled(buildSlaDelta(data.outcome));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setRunning(false);
    }
  }, [batchName, onEscrowSettled, outcome]);

  return { outcome, setOutcome, batchName, setBatchName, running, error, result, handleRun };
}

export function SlaEscrowTab(props: SlaEscrowTabProps) {
  const s = useSlaRunner(props.onEscrowSettled, props.onProofChange);

  return (
    <ModuleWorkspaceLayout
      title="SLA Escrow"
      description="Protect heavy $1.00 async API jobs with Trustless Work Soroban escrow—releasing automatically on verified 200 OK or refunding on a 500 server crash."
      inspector={props.inspector}
      primaryAction={
        <RunEscrowButton
          outcome={s.outcome}
          running={s.running}
          onClick={() => void s.handleRun()}
        />
      }
    >
      <SlaScenarioSelector
        outcome={s.outcome}
        onSelectOutcome={s.setOutcome}
        batchName={s.batchName}
        onChangeBatchName={s.setBatchName}
        error={s.error}
      />
      <EscrowMoneyFlowCard
        outcome={s.outcome}
        running={s.running}
        result={s.result}
        onOpenRawProof={props.onOpenRawProof}
      />
      <EscrowAuditTrailCard outcome={s.outcome} running={s.running} result={s.result} />
    </ModuleWorkspaceLayout>
  );
}
