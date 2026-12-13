"use client";

import { CheckCircle2, ExternalLink, Loader2, ShieldAlert } from "lucide-react";
import {
  PREVIEW_STEPS,
  STEP_LABELS,
  type EscrowStepTrace,
  type SlaDemoOutcome,
  type SlaEscrowDemoResponse,
} from "./types";

interface EscrowAuditTrailCardProps {
  outcome: SlaDemoOutcome;
  running: boolean;
  result: SlaEscrowDemoResponse | null;
}

function ConfirmedEventRow({ step, index }: { step: EscrowStepTrace; index: number }) {
  const meta = STEP_LABELS[step.step] ?? { title: step.step, detail: step.message };
  const isCrash = step.step === "start-dispute";

  return (
    <div className="flex flex-wrap items-start justify-between gap-3 px-5 py-3.5 hover:bg-[#F8FAFC]">
      <div className="flex min-w-0 items-start gap-3">
        <div className="mt-0.5 shrink-0">
          {isCrash ? (
            <ShieldAlert className="h-4 w-4 text-[#E11D48]" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-[#059669]" />
          )}
        </div>
        <div className="min-w-0">
          <div className="text-xs font-semibold text-slate-950">
            {index + 1}. {meta.title}
          </div>
          <p className="mt-0.5 text-xs text-slate-500">{meta.detail}</p>
        </div>
      </div>
      <a
        href={step.explorerUrl}
        target="_blank"
        rel="noreferrer"
        className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-blue-200 hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
      >
        <span>Verify on Stellar Expert</span>
        <ExternalLink className="h-3.5 w-3.5" />
      </a>
    </div>
  );
}

function PreviewEventRow(props: {
  index: number;
  title: string;
  detail: string;
  running: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3 px-5 py-3.5">
      <div className="flex min-w-0 items-start gap-3">
        <div className="mt-0.5 shrink-0">
          {props.running && props.index === 0 ? (
            <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" />
          ) : (
            <span className="flex h-4 w-4 items-center justify-center rounded-full border border-slate-300 font-mono text-[10px] font-semibold text-slate-400">
              {props.index + 1}
            </span>
          )}
        </div>
        <div className="min-w-0">
          <div className="text-xs font-semibold text-slate-800">{props.title}</div>
          <p className="mt-0.5 text-xs text-slate-500">{props.detail}</p>
        </div>
      </div>
      <span className="shrink-0 whitespace-nowrap rounded-full border border-slate-200 bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-medium text-slate-500">
        {props.running ? "Running..." : "Waiting"}
      </span>
    </div>
  );
}

export function EscrowAuditTrailCard({ outcome, running, result }: EscrowAuditTrailCardProps) {
  const preview = PREVIEW_STEPS[outcome];
  const subtitle = result
    ? `All ${result.steps.length} real Stellar Testnet steps confirmed in ${(result.elapsedMs / 1000).toFixed(1)}s.`
    : "Every step below runs live on Stellar Testnet when you click Run above.";

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-900/[0.08] bg-white shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-950">What Happens Step-by-Step</h2>
          <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
        </div>
        {running && (
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-amber-200 bg-[#FFFBEB] px-2.5 py-1 text-xs font-semibold text-[#D97706]">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>Running live (~25s)...</span>
          </span>
        )}
      </div>

      <div className="divide-y divide-slate-100">
        {result
          ? result.steps.map((step, idx) => (
              <ConfirmedEventRow key={`${step.step}-${step.txHash}`} step={step} index={idx} />
            ))
          : preview.map((step, idx) => (
              <PreviewEventRow
                key={step.step}
                index={idx}
                title={step.title}
                detail={step.detail}
                running={running}
              />
            ))}
      </div>
    </section>
  );
}
