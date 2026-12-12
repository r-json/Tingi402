"use client";

import { AlertTriangle, CheckCircle2, Flame, Loader2, ShieldCheck } from "lucide-react";
import type { SlaDemoOutcome } from "./types";

interface SlaModeSelectorProps {
  outcome: SlaDemoOutcome;
  onSelectOutcome: (next: SlaDemoOutcome) => void;
  batchName: string;
  onChangeBatchName: (next: string) => void;
  running: boolean;
  error: string | null;
  onRun: () => void;
}

function OutcomeOptionButton(props: {
  active: boolean;
  activeCls: string;
  titleCls: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={props.onClick}
      className={`rounded-lg border p-3.5 text-left transition ${
        props.active ? props.activeCls : "border-zinc-800 bg-zinc-950/60 hover:border-zinc-700"
      }`}
    >
      <div className={`flex items-center gap-2 text-xs font-semibold ${props.titleCls}`}>
        {props.icon}
        {props.title}
      </div>
      <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">{props.description}</p>
    </button>
  );
}

function OutcomeToggleCards({
  outcome,
  onSelect,
}: {
  outcome: SlaDemoOutcome;
  onSelect: (next: SlaDemoOutcome) => void;
}) {
  return (
    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
      <OutcomeOptionButton
        active={outcome === "healthy"}
        activeCls="border-emerald-500/60 bg-emerald-950/30"
        titleCls="text-emerald-300"
        icon={<CheckCircle2 className="h-4 w-4" />}
        title="Path A — Healthy API (200 OK)"
        description="Locks $1.00 USDC → returns BIR batch JSON + SHA-256 proof → approves → releases USDC to Provider."
        onClick={() => onSelect("healthy")}
      />
      <OutcomeOptionButton
        active={outcome === "crash"}
        activeCls="border-amber-500/60 bg-amber-950/30"
        titleCls="text-amber-300"
        icon={<Flame className="h-4 w-4" />}
        title="Path B — Simulate 500 Crash → Refund"
        description="Locks $1.00 USDC → API crashes (HTTP 500) → opens dispute → Arbiter resolves & refunds Caller."
        onClick={() => onSelect("crash")}
      />
    </div>
  );
}

function SlaRunControls(props: {
  batchName: string;
  onChangeBatchName: (next: string) => void;
  running: boolean;
  isHealthy: boolean;
  onRun: () => void;
}) {
  const label = props.running
    ? "Executing Live Soroban Escrow..."
    : props.isHealthy
      ? "Run Path A: Lock $1 → Release"
      : "Run Path B: Crash 500 → Refund";
  const btnCls = props.isHealthy
    ? "bg-emerald-500 text-zinc-950 shadow-emerald-500/20 hover:bg-emerald-400"
    : "bg-amber-400 text-zinc-950 shadow-amber-500/20 hover:bg-amber-300";

  return (
    <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
      <input
        type="text"
        value={props.batchName}
        onChange={(e) => props.onChangeBatchName(e.target.value)}
        className="flex-1 rounded-lg border border-zinc-800 bg-[#09090b] px-3 py-2 font-mono text-xs text-zinc-200 outline-none focus:border-emerald-500/50"
        placeholder="Async job batch name..."
      />
      <button
        type="button"
        onClick={props.onRun}
        disabled={props.running}
        className={`inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-xs font-semibold shadow-lg transition disabled:opacity-50 ${btnCls}`}
      >
        {props.running && <Loader2 className="h-4 w-4 animate-spin" />}
        {label}
      </button>
    </div>
  );
}

export function SlaModeSelector(props: SlaModeSelectorProps) {
  return (
    <div className="rounded-xl border border-zinc-800/90 bg-[#111114] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          <h3 className="text-sm font-semibold text-zinc-100">
            Trustless Work SLA Endpoint:{" "}
            <code className="font-mono text-emerald-300">POST /api/demo/async-job</code>
          </h3>
        </div>
        <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-xs text-emerald-300">
          $1.00 USDC · 15s SLA
        </span>
      </div>
      <OutcomeToggleCards outcome={props.outcome} onSelect={props.onSelectOutcome} />
      <SlaRunControls
        batchName={props.batchName}
        onChangeBatchName={props.onChangeBatchName}
        running={props.running}
        isHealthy={props.outcome === "healthy"}
        onRun={props.onRun}
      />
      {props.error && (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-950/30 p-3 text-xs text-rose-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{props.error}</span>
        </div>
      )}
    </div>
  );
}
