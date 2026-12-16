"use client";

import { ArrowRight } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { DeveloperWorkbench } from "./console/DeveloperWorkbench";
import { fetchWithFriendlyTimeout, parseJsonResponseSafe } from "./console/fetchJsonWithTimeout";
import { StepHeaderBanner } from "./console/StepHeaderBanner";
import { buildSlaWorkbenchEvents } from "./sla/buildSlaEvents";
import { buildSlaProofBundle } from "./sla/buildSlaProof";
import { EscrowAuditTrailCard } from "./sla/EscrowAuditTrailCard";
import { EscrowMoneyFlowCard } from "./sla/EscrowMoneyFlowCard";
import { ProviderReliabilityBadge } from "./sla/ProviderReliabilityBadge";
import { SlaScenarioSelector } from "./sla/SlaScenarioSelector";
import type {
  ProviderReliabilityUiStats,
  SlaDemoOutcome,
  SlaEscrowDemoResponse,
} from "./sla/types";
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
  const res = await fetchWithFriendlyTimeout("/api/demo/sla-escrow", {
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ outcome, batchName }),
    timeoutMs: 58_000,
    timeoutMessage:
      "Trustless Work + Soroban attestation took longer than expected. Click Retry to run again.",
  });
  const data = await parseJsonResponseSafe<SlaEscrowDemoResponse>(res);
  if (!res.ok || !data?.ok) {
    throw new Error(
      data?.message || `Escrow simulation failed (HTTP ${res.status}). Click Retry to try again.`
    );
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

function useProviderReliabilityStats() {
  const [stats, setStats] = useState<ProviderReliabilityUiStats | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/registry/stats", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { ok?: boolean; stats?: ProviderReliabilityUiStats };
      if (data.ok && data.stats) setStats(data.stats);
    } catch {
      // Preserve last known Soroban reliability snapshot on transient network hiccups
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { stats, setStats, loading, refresh };
}

function useSlaRunner(
  onEscrowSettled: (delta: Omit<LedgerDeltaEvent, "id">) => void,
  onStatsUpdated: (next: ProviderReliabilityUiStats | null) => void
) {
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
      if (data.registryAttestation?.stats) onStatsUpdated(data.registryAttestation.stats);
      onEscrowSettled(buildSlaDelta(data.outcome));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setRunning(false);
    }
  }, [batchName, onEscrowSettled, onStatsUpdated, outcome]);

  return { outcome, setOutcome, batchName, setBatchName, running, error, result, handleRun };
}

function Step2NextBar({ onNextStep }: { onNextStep: () => void }) {
  return (
    <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-dashed border-neutral-200 bg-white px-5 py-4 sm:flex-row sm:items-center">
      <div>
        <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
          Final Step in ReceiptAI
        </div>
        <div className="mt-0.5 text-sm font-semibold text-[#0A0A0A]">
          Ready to cash out your API earnings into local currency (PHP, BRL, COP, ARS, THB)?
        </div>
      </div>
      <button
        type="button"
        onClick={onNextStep}
        className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#0A0A0A] px-4 py-2 text-xs font-semibold text-white transition hover:bg-neutral-800"
      >
        <span>Continue to Step 3</span>
        <ArrowRight className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function Step2MainColumn(props: {
  s: ReturnType<typeof useSlaRunner>;
  reliability: ReturnType<typeof useProviderReliabilityStats>;
  onNextStep: () => void;
}) {
  const { s, reliability, onNextStep } = props;
  return (
    <div className="min-w-0 space-y-4 lg:col-span-7">
      <ProviderReliabilityBadge
        stats={reliability.stats}
        loading={reliability.loading}
        onRefresh={() => void reliability.refresh()}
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
      <EscrowAuditTrailCard outcome={s.outcome} running={s.running} result={s.result} />
      <Step2NextBar onNextStep={onNextStep} />
    </div>
  );
}

function Step2WorkspaceGrid(props: {
  tabProps: SlaEscrowTabProps;
  s: ReturnType<typeof useSlaRunner>;
  reliability: ReturnType<typeof useProviderReliabilityStats>;
}) {
  const { tabProps, s, reliability } = props;
  const proof = buildSlaProofBundle(s.result, reliability.stats);
  const events = buildSlaWorkbenchEvents(s);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
      <Step2MainColumn s={s} reliability={reliability} onNextStep={tabProps.onNextStep} />
      <div className="min-w-0 lg:col-span-5">
        <DeveloperWorkbench
          mode="sla-escrow"
          priceUsd="1.00"
          payTo={tabProps.payTo}
          network={tabProps.network}
          events={events}
          proof={proof}
        />
      </div>
    </div>
  );
}

export function SlaEscrowTab(props: SlaEscrowTabProps) {
  const reliability = useProviderReliabilityStats();
  const handleStatsUpdated = useCallback(
    (next: ProviderReliabilityUiStats | null) => {
      if (next) reliability.setStats(next);
      else void reliability.refresh();
    },
    [reliability]
  );
  const s = useSlaRunner(props.onEscrowSettled, handleStatsUpdated);

  return (
    <div className="space-y-5">
      <StepHeaderBanner
        title="2. Auto-Refund If Your API Crashes"
        subtitle="When a client pays $1.00 for a heavy job, the money waits in a neutral vault. If your server works, you get paid. If it crashes, they get refunded automatically — and every outcome is attested on our Soroban SLA registry."
        contextBanner="Now a client pays $1.00 for a heavy batch job. Pick whether your server succeeds or crashes—and watch what happens to the money and on-chain provider reliability automatically."
        poweredBy={["Trustless Work", "TingiSlaRegistry (Soroban Rust)"]}
      />
      <Step2WorkspaceGrid tabProps={props} s={s} reliability={reliability} />
    </div>
  );
}
