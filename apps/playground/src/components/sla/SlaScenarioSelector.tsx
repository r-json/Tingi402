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
    active: "border-emerald-300 bg-[#ECFDF5]/80 ring-2 ring-emerald-200/70",
    badge: "border-emerald-200 bg-white text-[#059669]",
  },
  rose: {
    active: "border-rose-300 bg-[#FFF1F2]/80 ring-2 ring-rose-200/70",
    badge: "border-rose-200 bg-white text-[#E11D48]",
  },
} as const;

function ChoiceStatusIcon({ tone }: { tone: "emerald" | "rose" }) {
  return tone === "emerald" ? (
    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" />
  ) : (
    <ShieldAlert className="h-4 w-4 shrink-0 text-[#E11D48]" />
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
    : "border-slate-200 bg-[#F8FAFC] hover:border-slate-300 hover:bg-white";

  return (
    <button
      type="button"
      onClick={props.onClick}
      className={`rounded-xl border p-4 text-left transition ${frameCls}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          {props.label}
        </span>
        <span
          className={`whitespace-nowrap rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold ${s.badge}`}
        >
          {props.badge}
        </span>
      </div>
      <div className="mt-2 flex items-center gap-2 text-sm font-semibold text-slate-950">
        <ChoiceStatusIcon tone={props.tone} />
        <span>{props.title}</span>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{props.description}</p>
    </button>
  );
}

function BatchInputSlot(props: { batchName: string; onChangeBatchName: (next: string) => void }) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-2.5">
      <label
        htmlFor="sla-batch-name"
        className="whitespace-nowrap text-xs font-medium text-slate-500"
      >
        Batch Job ID
      </label>
      <input
        id="sla-batch-name"
        type="text"
        value={props.batchName}
        onChange={(e) => props.onChangeBatchName(e.target.value)}
        className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2 font-mono text-xs text-slate-800 outline-none focus:border-blue-400 focus:bg-white sm:max-w-xs"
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
    ? "bg-[#2563EB] shadow-[0_1px_2px_rgba(37,99,235,0.28),0_8px_20px_-8px_rgba(37,99,235,0.5)] hover:bg-[#1D4ED8]"
    : "bg-[#E11D48] shadow-[0_1px_2px_rgba(225,29,72,0.28),0_8px_20px_-8px_rgba(225,29,72,0.45)] hover:bg-rose-700";
  const btnText = props.running
    ? "Running Live Vault on Stellar (~25s)..."
    : isHealthy
      ? "Run Scenario A: API Works (+$1.00 to You)"
      : "Run Scenario B: Server Crashes ($1.00 Refund)";

  return (
    <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 md:flex-row md:items-center md:justify-between">
      <BatchInputSlot batchName={props.batchName} onChangeBatchName={props.onChangeBatchName} />
      <button
        type="button"
        onClick={props.onRun}
        disabled={props.running}
        className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg px-5 py-2.5 text-sm font-semibold text-white transition disabled:opacity-60 ${btnCls}`}
      >
        {props.running ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Play className="h-4 w-4" />
        )}
        <span>{btnText}</span>
      </button>
    </div>
  );
}

export function SlaScenarioSelector(props: SlaScenarioSelectorProps) {
  return (
    <section className="rounded-2xl border border-slate-900/[0.08] bg-white p-5 shadow-card sm:p-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <ScenarioChoiceCard
          active={props.outcome === "healthy"}
          tone="emerald"
          label="Scenario A"
          title="My API Works (200 OK)"
          description="Your server finishes the batch job cleanly. The safe vault releases $1.00 directly into your earnings."
          badge="You get +$1.00"
          onClick={() => props.onSelectOutcome("healthy")}
        />
        <ScenarioChoiceCard
          active={props.outcome === "crash"}
          tone="rose"
          label="Scenario B"
          title="My Server Crashes (500 Error)"
          description="Your server throws a 500 crash mid-job. The vault catches it and auto-refunds $1.00 back to the customer."
          badge="Customer refunded $1.00"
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
        <div className="mt-3.5 flex items-start gap-2 rounded-lg border border-rose-200 bg-[#FFF1F2] px-3.5 py-2.5 text-xs text-rose-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#E11D48]" />
          <span>{props.error}</span>
        </div>
      )}
    </section>
  );
}
