"use client";

import { ArrowRight } from "lucide-react";
import { useCallback, useState } from "react";
import { CodeSnippetPanel } from "./CodeSnippetPanel";
import { StepHeaderBanner } from "./console/StepHeaderBanner";
import { UnderTheHoodDrawer } from "./console/UnderTheHoodDrawer";
import { buildSlaProofBundle } from "./sla/buildSlaProof";
import { EscrowAuditTrailCard } from "./sla/EscrowAuditTrailCard";
import { EscrowMoneyFlowCard } from "./sla/EscrowMoneyFlowCard";
import { SlaScenarioSelector } from "./sla/SlaScenarioSelector";
import type { SlaDemoOutcome, SlaEscrowDemoResponse } from "./sla/types";
import type { LedgerDeltaEvent } from "./wallet/types";

interface SlaEscrowTabProps {
  payTo: string;
  network: string;
  onEscrowSettled: (delta: Omit<LedgerDeltaEvent, "id">) => void;
  onNextStep: () => void;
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
    throw new Error(data.message || `Escrow simulation failed (HTTP ${res.status})`);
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

function useSlaRunner(onEscrowSettled: (delta: Omit<LedgerDeltaEvent, "id">) => void) {
  const [outcome, setOutcome] = useState<SlaDemoOutcome>("healthy");
  const [batchName, setBatchName] = useState("PH-BIR-Q4-Receipts-Batch");
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SlaEscrowDemoResponse | null>(null);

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

function EscrowDetailsGrid(props: {
  outcome: SlaDemoOutcome;
  running: boolean;
  result: SlaEscrowDemoResponse | null;
  payTo: string;
  network: string;
}) {
  const proof = buildSlaProofBundle(props.result);
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
      <div className="min-w-0 lg:col-span-7">
        <EscrowAuditTrailCard
          outcome={props.outcome}
          running={props.running}
          result={props.result}
        />
      </div>
      <div className="min-w-0 space-y-4 lg:col-span-5">
        <div className="overflow-hidden rounded-xl border border-[#1E293B] shadow-card">
          <CodeSnippetPanel
            mode="sla-escrow"
            priceUsd="1.00"
            payTo={props.payTo}
            network={props.network}
          />
        </div>
        <UnderTheHoodDrawer
          title="Under the Hood (For Judges & Devs)"
          subtitle="Inspect Soroban contract ID, SHA-256 hash & raw tx traces"
          proof={proof}
        />
      </div>
    </div>
  );
}

function Step2NextBar({ onNextStep }: { onNextStep: () => void }) {
  return (
    <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-slate-900/[0.08] bg-white px-5 py-4 shadow-card sm:flex-row sm:items-center">
      <div>
        <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">
          Final Chapter in Your API Business
        </div>
        <div className="mt-0.5 text-sm font-semibold text-slate-950">
          Ready to turn your API earnings into Philippine Pesos?
        </div>
      </div>
      <button
        type="button"
        onClick={onNextStep}
        className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-slate-950 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800"
      >
        <span>Next: Step 3 — Cash out your earnings to GCash / QRPh</span>
        <ArrowRight className="h-4 w-4" />
      </button>
    </div>
  );
}

export function SlaEscrowTab(props: SlaEscrowTabProps) {
  const s = useSlaRunner(props.onEscrowSettled);

  return (
    <div className="space-y-6">
      <StepHeaderBanner
        title="2. Auto-Refund If Your API Crashes"
        subtitle="When a client pays $1.00 for a heavy job, the money waits in a safe vault. If your server delivers, you get paid. If it crashes, they get refunded automatically."
        contextBanner="Now a client sends a bigger $1.00 batch job. Choose whether your server succeeds or crashes—and watch what happens to the money automatically."
        poweredBy={["Trustless Work"]}
      />
      <SlaScenarioSelector
        outcome={s.outcome}
        onSelectOutcome={s.setOutcome}
        batchName={s.batchName}
        onChangeBatchName={s.setBatchName}
        running={s.running}
        error={s.error}
        onRun={() => void s.handleRun()}
      />
      <EscrowMoneyFlowCard outcome={s.outcome} running={s.running} result={s.result} />
      <EscrowDetailsGrid
        outcome={s.outcome}
        running={s.running}
        result={s.result}
        payTo={props.payTo}
        network={props.network}
      />
      <Step2NextBar onNextStep={props.onNextStep} />
    </div>
  );
}
