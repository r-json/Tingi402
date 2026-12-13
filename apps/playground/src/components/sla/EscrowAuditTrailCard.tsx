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
    <div className="flex flex-wrap items-start justify-between gap-3 px-5 py-3.5 transition hover:bg-[#FAFAFA]">
      <div className="flex min-w-0 items-start gap-3">
        <div className="mt-0.5 shrink-0">
          {isCrash ? (
            <ShieldAlert className="h-4 w-4 text-rose-600" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          )}
        </div>
        <div className="min-w-0">
          <div className="text-xs font-semibold text-[#0A0A0A]">
            {index + 1}. {meta.title}
          </div>
          <p className="mt-0.5 text-xs text-[#52525B]">{meta.detail}</p>
        </div>
      </div>
      <a
        href={step.explorerUrl}
        target="_blank"
        rel="noreferrer"
        className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-neutral-200 bg-white px-2.5 py-1 text-xs font-medium text-[#0A0A0A] transition hover:border-[#FA5D19]/40 hover:bg-[#FFF3ED] hover:text-[#C2410C]"
      >
        <span>Verify on Stellar Expert</span>
        <ExternalLink className="h-3 w-3" />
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
            <Loader2 className="h-4 w-4 animate-spin text-[#FA5D19]" />
          ) : (
            <span className="flex h-4 w-4 items-center justify-center rounded-full border border-neutral-300 font-mono text-[10px] font-semibold text-neutral-400">
              {props.index + 1}
            </span>
          )}
        </div>
        <div className="min-w-0">
          <div className="text-xs font-semibold text-[#0A0A0A]">{props.title}</div>
          <p className="mt-0.5 text-xs text-[#52525B]">{props.detail}</p>
        </div>
      </div>
      <span className="shrink-0 whitespace-nowrap rounded-full border border-neutral-200 bg-[#FAFAFA] px-2.5 py-0.5 text-[11px] font-medium text-neutral-500">
        {props.running ? "Running..." : "Waiting"}
      </span>
    </div>
  );
}

export function EscrowAuditTrailCard({ outcome, running, result }: EscrowAuditTrailCardProps) {
  const preview = PREVIEW_STEPS[outcome];
  const subtitle = result
    ? `All ${result.steps.length} live steps confirmed in ${(result.elapsedMs / 1000).toFixed(1)}s.`
    : "Every step below runs live when you click Run above.";

  return (
    <section className="overflow-hidden rounded-2xl border border-neutral-200/80 bg-white shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-neutral-200 px-5 py-3.5">
        <div>
          <h2 className="text-sm font-semibold text-[#0A0A0A]">What Happens Step-by-Step</h2>
          <p className="mt-0.5 text-xs text-[#52525B]">{subtitle}</p>
        </div>
        {running && (
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>Running live (~25s)...</span>
          </span>
        )}
      </div>

      <div className="divide-y divide-neutral-100">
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
