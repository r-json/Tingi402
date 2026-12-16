"use client";

import { AlertTriangle, CheckCircle2, Loader2, Play, ShieldAlert } from "lucide-react";
import type { SlaDemoOutcome } from "./types";

interface SlaScenarioSelectorProps {
  outcome: SlaDemoOutcome;
  onSelectOutcome: (next: SlaDemoOutcome) => void;
  batchName: string;
  onChangeBatchName: (next: string) => void;
  running: boolean;
  error: string | null;
  onRun: () => void;
}

const CHOICE_STYLES = {
  emerald: {
    active: "border-emerald-300 bg-emerald-50/70 ring-2 ring-emerald-200/70",
    badge: "border-emerald-200 bg-white text-emerald-700",
  },
  rose: {
    active: "border-rose-300 bg-rose-50/75 ring-2 ring-rose-200/70",
    badge: "border-rose-200 bg-white text-rose-700",
  },
} as const;

function ChoiceStatusIcon({ tone }: { tone: "emerald" | "rose" }) {
  return tone === "emerald" ? (
    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
  ) : (
    <ShieldAlert className="h-4 w-4 shrink-0 text-rose-600" />
  );
}

function ScenarioChoiceCard(props: {
  active: boolean;
  tone: "emerald" | "rose";
  label: string;
  title: string;
  description: string;
  badge: string;
  onClick: () => void;
}) {
  const s = CHOICE_STYLES[props.tone];
  const frameCls = props.active
    ? s.active
    : "border-neutral-200 bg-[#FAFAFA] hover:border-neutral-300 hover:bg-white";

  return (
    <button
      type="button"
      onClick={props.onClick}
      className={`rounded-xl border p-4 text-left transition ${frameCls}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
          {props.label}
        </span>
        <span
          className={`whitespace-nowrap rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${s.badge}`}
        >
          {props.badge}
        </span>
      </div>
      <div className="mt-2 flex items-center gap-2 text-sm font-semibold text-[#0A0A0A]">
        <ChoiceStatusIcon tone={props.tone} />
        <span>{props.title}</span>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-[#52525B]">{props.description}</p>
    </button>
  );
}

function BatchInputSlot(props: { batchName: string; onChangeBatchName: (next: string) => void }) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-2.5">
      <label
        htmlFor="sla-batch-name"
        className="whitespace-nowrap text-xs font-medium text-[#52525B]"
      >
        Batch Job ID
      </label>
      <input
        id="sla-batch-name"
        type="text"
        value={props.batchName}
        onChange={(e) => props.onChangeBatchName(e.target.value)}
        className="min-w-0 flex-1 rounded-xl border border-neutral-200 bg-[#FAFAFA] px-3 py-2 font-mono text-xs text-[#0A0A0A] outline-none focus:border-[#FA5D19] focus:bg-white"
        placeholder="PH-BIR-Q4-Receipts-Batch"
      />
    </div>
  );
}

function RunSimulationBar(props: {
  outcome: SlaDemoOutcome;
  batchName: string;
  running: boolean;
  onChangeBatchName: (next: string) => void;
  onRun: () => void;
}) {
  const isHealthy = props.outcome === "healthy";
  const btnCls = isHealthy
    ? "bg-[#FA5D19] shadow-[0_1px_2px_rgba(250,93,25,0.35),0_8px_20px_-8px_rgba(250,93,25,0.55)] hover:bg-[#E04D0E]"
    : "bg-rose-600 shadow-[0_1px_2px_rgba(244,63,94,0.3),0_8px_20px_-8px_rgba(244,63,94,0.45)] hover:bg-rose-700";
  const btnText = props.running
    ? "Running Live Safe Vault (~25s)..."
    : isHealthy
      ? "Run Scenario A (Get Paid +$1.00)"
      : "Run Scenario B (Auto-Refund $1.00)";

  return (
    <div className="mt-4 flex flex-col gap-3 border-t border-dashed border-neutral-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
      <BatchInputSlot batchName={props.batchName} onChangeBatchName={props.onChangeBatchName} />
      <button
        type="button"
        onClick={props.onRun}
        disabled={props.running}
        className={`inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 py-2.5 text-xs font-semibold text-white transition disabled:opacity-60 ${btnCls}`}
      >
        {props.running ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Play className="h-3.5 w-3.5" />
        )}
        <span>{btnText}</span>
      </button>
    </div>
  );
}

function ScenarioErrorBanner(props: { error: string; running: boolean; onRetry: () => void }) {
  return (
    <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
      <div className="flex min-w-0 items-start gap-2">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
        <span>{props.error}</span>
      </div>
      <button
        type="button"
        onClick={props.onRetry}
        disabled={props.running}
        className="shrink-0 rounded-full border border-rose-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
      >
        Retry
      </button>
    </div>
  );
}

export function SlaScenarioSelector(props: SlaScenarioSelectorProps) {
  return (
    <section className="rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-card">
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <ScenarioChoiceCard
          active={props.outcome === "healthy"}
          tone="emerald"
          label="Scenario A"
          title="My API Works (200 OK)"
          description="Your server finishes the batch cleanly. The neutral vault releases $1.00 directly into your earnings."
          badge="You get paid $1.00"
          onClick={() => props.onSelectOutcome("healthy")}
        />
        <ScenarioChoiceCard
          active={props.outcome === "crash"}
          tone="rose"
          label="Scenario B"
          title="My Server Crashes (500 Error)"
          description="Your server throws a 500 crash mid-job. The vault catches it and auto-refunds $1.00 back to the caller."
          badge="Customer auto-refunded"
          onClick={() => props.onSelectOutcome("crash")}
        />
      </div>
      <RunSimulationBar
        outcome={props.outcome}
        batchName={props.batchName}
        running={props.running}
        onChangeBatchName={props.onChangeBatchName}
        onRun={props.onRun}
      />
      {props.error && (
        <ScenarioErrorBanner error={props.error} running={props.running} onRetry={props.onRun} />
      )}
    </section>
  );
}
