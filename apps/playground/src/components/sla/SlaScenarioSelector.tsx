"use client";

import { AlertTriangle, CheckCircle2, ShieldAlert } from "lucide-react";
import type { SlaDemoOutcome } from "./types";

interface SlaScenarioSelectorProps {
  outcome: SlaDemoOutcome;
  onSelectOutcome: (next: SlaDemoOutcome) => void;
  batchName: string;
  onChangeBatchName: (next: string) => void;
  error: string | null;
}

function ScenarioSegmentOption(props: {
  active: boolean;
  tone: "emerald" | "rose";
  title: string;
  description: string;
  onClick: () => void;
}) {
  const activeStyle =
    props.tone === "emerald"
      ? "border-emerald-200 bg-emerald-50/70 ring-1 ring-emerald-200"
      : "border-rose-200 bg-rose-50/70 ring-1 ring-rose-200";
  const iconCls = props.tone === "emerald" ? "text-emerald-600" : "text-rose-600";

  return (
    <button
      type="button"
      onClick={props.onClick}
      className={`rounded-lg border p-3.5 text-left transition ${
        props.active
          ? activeStyle
          : "border-slate-200 bg-slate-50/60 hover:border-slate-300 hover:bg-white"
      }`}
    >
      <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
        {props.tone === "emerald" ? (
          <CheckCircle2 className={`h-4 w-4 shrink-0 ${iconCls}`} />
        ) : (
          <ShieldAlert className={`h-4 w-4 shrink-0 ${iconCls}`} />
        )}
        <span>{props.title}</span>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{props.description}</p>
    </button>
  );
}

function BatchNameRow({
  batchName,
  onChangeBatchName,
}: {
  batchName: string;
  onChangeBatchName: (next: string) => void;
}) {
  return (
    <div className="mt-3.5 flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-3.5">
      <label htmlFor="sla-batch-name" className="text-xs font-medium text-slate-500">
        Async Job Batch ID
      </label>
      <input
        id="sla-batch-name"
        type="text"
        value={batchName}
        onChange={(e) => onChangeBatchName(e.target.value)}
        className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs text-slate-800 outline-none focus:border-slate-400 focus:bg-white"
        placeholder="PH-BIR-Q4-Receipts-Batch"
      />
    </div>
  );
}

export function SlaScenarioSelector(props: SlaScenarioSelectorProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Select Execution Scenario
        </span>
        <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-mono text-[11px] tabular-nums text-slate-600">
          POST /api/demo/async-job · $1.00 USDC · 15s SLA
        </span>
      </div>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <ScenarioSegmentOption
          active={props.outcome === "healthy"}
          tone="emerald"
          title="Healthy Endpoint (200 OK -> Release)"
          description="Valid response verified via SHA-256; $1.00 USDC releases to API Provider."
          onClick={() => props.onSelectOutcome("healthy")}
        />
        <ScenarioSegmentOption
          active={props.outcome === "crash"}
          tone="rose"
          title="Crashed Endpoint (500 Error -> Refund)"
          description="Endpoint fails mid-job; dispute resolves automatically and $1.00 USDC refunds to Buyer."
          onClick={() => props.onSelectOutcome("crash")}
        />
      </div>
      <BatchNameRow batchName={props.batchName} onChangeBatchName={props.onChangeBatchName} />
      {props.error && (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{props.error}</span>
        </div>
      )}
    </section>
  );
}
