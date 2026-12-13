"use client";

import { AlertTriangle, CheckCircle2, Loader2, Lock, XCircle, Zap } from "lucide-react";
import { ReceiptPayloadSelector } from "./ReceiptPayloadSelector";
import type { PaidExecutionState, Probe402State, StepVisualState, X402Stage } from "./types";

interface X402TimelineCardProps {
  receiptText: string;
  onChangeReceipt: (next: string) => void;
  stage: X402Stage;
  stepMode: boolean;
  onToggleStepMode: () => void;
  busy: boolean;
  probeResult: Probe402State | null;
  paidResult: PaidExecutionState | null;
  actionError: string | null;
  onProbe: () => void;
  onPayOnly: () => void;
}

const STEP_ORDER: Record<X402Stage, number> = {
  idle: 0,
  probing: 1,
  probed: 2,
  signing: 3,
  settling: 4,
  settled: 5,
  error: -1,
};

function resolveErrorStepState(index: number, hasProbe: boolean): StepVisualState {
  if (hasProbe && index <= 2) return "done";
  const failIdx = hasProbe ? 3 : 1;
  return index === failIdx ? "error" : "idle";
}

function resolveStepState(index: number, stage: X402Stage, hasProbe: boolean): StepVisualState {
  if (stage === "error") return resolveErrorStepState(index, hasProbe);
  if (stage === "probed") return index <= 2 ? "done" : "idle";
  const rank = STEP_ORDER[stage];
  if (index < rank) return "done";
  return index === rank ? "active" : "idle";
}

function StepIconBadge({ index, state }: { index: number; state: StepVisualState }) {
  if (state === "done") return <CheckCircle2 className="h-4 w-4 text-emerald-600" />;
  if (state === "error") return <XCircle className="h-4 w-4 text-rose-600" />;
  if (state === "active") return <Loader2 className="h-4 w-4 animate-spin text-blue-700" />;
  return (
    <span className="flex h-4 w-4 items-center justify-center rounded-full border border-slate-300 font-mono text-[10px] font-medium text-slate-500">
      {index}
    </span>
  );
}

function StepRow(props: {
  index: number;
  title: string;
  description: string;
  state: StepVisualState;
  badge?: { label: string; tone: string } | null;
}) {
  return (
    <div className="flex items-start gap-3 py-3 first:pt-1 last:pb-1">
      <div className="mt-0.5 shrink-0">
        <StepIconBadge index={props.index} state={props.state} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`text-sm font-medium ${
              props.state === "idle" ? "text-slate-600" : "text-slate-900"
            }`}
          >
            {props.title}
          </span>
          {props.badge && (
            <span
              className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${props.badge.tone}`}
            >
              {props.badge.label}
            </span>
          )}
        </div>
        <p className="mt-0.5 text-xs text-slate-500">{props.description}</p>
      </div>
    </div>
  );
}

function ManualStepBar({
  busy,
  onProbe,
  onPayOnly,
}: {
  busy: boolean;
  onProbe: () => void;
  onPayOnly: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-slate-50/40 px-5 py-3">
      <button
        type="button"
        onClick={onProbe}
        disabled={busy}
        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 disabled:opacity-50"
      >
        <Lock className="h-4 w-4" />
        1. Probe Unpaid (HTTP 402)
      </button>
      <button
        type="button"
        onClick={onPayOnly}
        disabled={busy}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-50 disabled:opacity-50"
      >
        <Zap className="h-4 w-4 text-slate-600" />
        2. Sign &amp; Settle ($0.01)
      </button>
    </div>
  );
}

function buildStepBadges(probe: Probe402State | null, paid: PaidExecutionState | null) {
  const s2 = probe
    ? { label: `HTTP ${probe.status}`, tone: "border-amber-200 bg-amber-50 text-amber-800" }
    : null;
  const s3 = paid ? { label: "0 XLM Gas", tone: "border-sky-200 bg-sky-50 text-sky-800" } : null;
  const s4 = paid
    ? {
        label: `HTTP ${paid.settlement.status} · ${(paid.elapsedMs / 1000).toFixed(2)}s`,
        tone: "border-emerald-200 bg-emerald-50 text-emerald-700",
      }
    : null;
  return { s2, s3, s4 };
}

function PipelineHeaderBar({
  stepMode,
  onToggleStepMode,
}: {
  stepMode: boolean;
  onToggleStepMode: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3.5">
      <div>
        <h2 className="text-sm font-semibold text-slate-900">Live Settlement Pipeline</h2>
        <p className="text-xs text-slate-500">
          Endpoint: <code className="font-mono text-slate-700">POST /api/demo/receipt-ocr</code>
        </p>
      </div>
      <button
        type="button"
        onClick={onToggleStepMode}
        className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium transition ${
          stepMode
            ? "border-slate-900 bg-slate-900 text-white"
            : "border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:text-slate-900"
        }`}
      >
        <span>Step-by-Step Mode</span>
        <span className="font-mono text-[10px]">{stepMode ? "ON" : "OFF"}</span>
      </button>
    </div>
  );
}

const TIMELINE_STEPS = [
  {
    index: 1,
    title: "Unpaid Request Sent",
    description: "Client calls /api/demo/receipt-ocr without payment credentials.",
  },
  {
    index: 2,
    title: "Payment Required (HTTP 402)",
    description: "Middleware requests $0.01 USDC via Stellar x402.",
  },
  {
    index: 3,
    title: "Gasless Authorization Signed",
    description: "Buyer signs Soroban auth entry (0 XLM network fee via OpenZeppelin facilitator).",
  },
  {
    index: 4,
    title: "Settled & Unlocked (HTTP 200)",
    description: "Finalized on Stellar Testnet; structured receipt returned.",
  },
] as const;

function TimelineStepsList({
  stage,
  probeResult,
  paidResult,
}: {
  stage: X402Stage;
  probeResult: Probe402State | null;
  paidResult: PaidExecutionState | null;
}) {
  const hasProbe = Boolean(probeResult);
  const badges = buildStepBadges(probeResult, paidResult);
  const badgeMap: Record<number, { label: string; tone: string } | null> = {
    2: badges.s2,
    3: badges.s3,
    4: badges.s4,
  };

  return (
    <div className="divide-y divide-slate-100 px-5 py-3">
      {TIMELINE_STEPS.map((item) => (
        <StepRow
          key={item.index}
          index={item.index}
          title={item.title}
          description={item.description}
          state={resolveStepState(item.index, stage, hasProbe)}
          badge={badgeMap[item.index]}
        />
      ))}
    </div>
  );
}

export function X402TimelineCard(props: X402TimelineCardProps) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <PipelineHeaderBar stepMode={props.stepMode} onToggleStepMode={props.onToggleStepMode} />
      <ReceiptPayloadSelector
        receiptText={props.receiptText}
        onChangeReceipt={props.onChangeReceipt}
      />
      {props.stepMode && (
        <ManualStepBar busy={props.busy} onProbe={props.onProbe} onPayOnly={props.onPayOnly} />
      )}
      <TimelineStepsList
        stage={props.stage}
        probeResult={props.probeResult}
        paidResult={props.paidResult}
      />
      {props.actionError && (
        <div className="mx-5 mb-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{props.actionError}</span>
        </div>
      )}
    </section>
  );
}
