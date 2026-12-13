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

function ConfirmedStepRow({ step, index }: { step: EscrowStepTrace; index: number }) {
  const meta = STEP_LABELS[step.step] ?? { title: step.step, signer: "Stellar Signer" };
  const isDisputeTrigger = step.step === "start-dispute";

  return (
    <tr className="hover:bg-slate-50/70">
      <td className="py-3 pl-5 pr-2 font-mono text-xs tabular-nums text-slate-400">{index + 1}</td>
      <td className="py-3 pr-3">
        <div className="flex items-center gap-2">
          {isDisputeTrigger ? (
            <ShieldAlert className="h-4 w-4 shrink-0 text-rose-600" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          )}
          <span className="text-xs font-semibold text-slate-900">{meta.title}</span>
        </div>
        <div className="mt-0.5 pl-6 text-[11px] text-slate-500">Signer: {meta.signer}</div>
      </td>
      <td className="hidden py-3 pr-3 font-mono text-[11px] tabular-nums text-slate-500 sm:table-cell">
        {step.txHash.slice(0, 10)}...{step.txHash.slice(-6)}
      </td>
      <td className="py-3 pl-2 pr-5 text-right">
        <a
          href={step.explorerUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
        >
          Verify Tx
          <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
        </a>
      </td>
    </tr>
  );
}

function PreviewStepRow({
  index,
  title,
  signer,
  running,
}: {
  index: number;
  title: string;
  signer: string;
  running: boolean;
}) {
  return (
    <tr>
      <td className="py-3 pl-5 pr-2 font-mono text-xs tabular-nums text-slate-400">{index + 1}</td>
      <td className="py-3 pr-3">
        <div className="flex items-center gap-2">
          {running && index === 0 ? (
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-blue-700" />
          ) : (
            <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-slate-300 font-mono text-[10px] text-slate-400">
              {index + 1}
            </span>
          )}
          <span className="text-xs font-medium text-slate-700">{title}</span>
        </div>
        <div className="mt-0.5 pl-6 text-[11px] text-slate-400">Signer: {signer}</div>
      </td>
      <td className="hidden py-3 pr-3 font-mono text-[11px] text-slate-400 sm:table-cell">
        {running ? "Pending..." : "Awaiting run"}
      </td>
      <td className="py-3 pl-2 pr-5 text-right">
        <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[10px] text-slate-500">
          {running ? "In Progress" : "Ready"}
        </span>
      </td>
    </tr>
  );
}

function AuditTrailHeader({
  running,
  result,
}: {
  running: boolean;
  result: SlaEscrowDemoResponse | null;
}) {
  const subtitle = result
    ? `Confirmed on Stellar Testnet in ${(result.elapsedMs / 1000).toFixed(1)}s · Contract ${result.contractId.slice(0, 8)}...${result.contractId.slice(-4)}`
    : "Every state transition executes as an immutable Soroban transaction on Stellar Testnet.";

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3.5">
      <div>
        <h2 className="text-sm font-semibold text-slate-900">Lifecycle Audit Trail</h2>
        <p className="text-xs text-slate-500">{subtitle}</p>
      </div>
      {running && (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Executing on Testnet (~25s)...
        </span>
      )}
    </div>
  );
}

export function EscrowAuditTrailCard({ outcome, running, result }: EscrowAuditTrailCardProps) {
  const preview = PREVIEW_STEPS[outcome];

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <AuditTrailHeader running={running} result={result} />
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              <th className="py-2 pl-5 pr-2">#</th>
              <th className="py-2 pr-3">Transition</th>
              <th className="hidden py-2 pr-3 sm:table-cell">Transaction</th>
              <th className="py-2 pl-2 pr-5 text-right">Proof</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {result
              ? result.steps.map((step, idx) => (
                  <ConfirmedStepRow key={`${step.step}-${step.txHash}`} step={step} index={idx} />
                ))
              : preview.map((step, idx) => (
                  <PreviewStepRow
                    key={step.step}
                    index={idx}
                    title={step.title}
                    signer={step.signer}
                    running={running}
                  />
                ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
