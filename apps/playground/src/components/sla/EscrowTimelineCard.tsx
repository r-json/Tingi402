"use client";

import { ArrowRight, CheckCircle2, ExternalLink } from "lucide-react";
import { STEP_LABELS, type EscrowStepTrace, type SlaEscrowDemoResponse } from "./types";

function EscrowHeaderBar({ result }: { result: SlaEscrowDemoResponse }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 bg-zinc-950/60 px-4 py-3">
      <div>
        <div className="text-xs font-semibold text-white">
          Soroban Single-Release Escrow Transition Log ({(result.elapsedMs / 1000).toFixed(1)}s)
        </div>
        <div className="mt-0.5 font-mono text-[11px] text-zinc-400">
          Contract: <span className="text-zinc-200">{result.contractId}</span>
        </div>
      </div>
      <a
        href={result.escrowViewerUrl}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25"
      >
        Trustless Work Viewer
        <ExternalLink className="h-3.5 w-3.5" />
      </a>
    </div>
  );
}

function BalanceDeltaStrip({ result }: { result: SlaEscrowDemoResponse }) {
  const callerBefore = Number(result.balances.callerBefore?.usdcBalance ?? 0).toFixed(2);
  const callerAfter = Number(result.balances.callerAfter?.usdcBalance ?? 0).toFixed(2);
  const provBefore = Number(result.balances.providerBefore?.usdcBalance ?? 0).toFixed(2);
  const provAfter = Number(result.balances.providerAfter?.usdcBalance ?? 0).toFixed(2);

  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
      <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3 font-mono text-xs">
        <div className="text-[10px] uppercase tracking-wider text-zinc-500">
          Caller USDC Balance
        </div>
        <div className="mt-1 flex items-center gap-1.5 text-zinc-200">
          <span>{callerBefore}</span>
          <ArrowRight className="h-3 w-3 text-zinc-500" />
          <span className="text-emerald-300">{callerAfter} USDC</span>
        </div>
      </div>
      <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3 font-mono text-xs">
        <div className="text-[10px] uppercase tracking-wider text-zinc-500">
          Provider USDC Balance
        </div>
        <div className="mt-1 flex items-center gap-1.5 text-zinc-200">
          <span>{provBefore}</span>
          <ArrowRight className="h-3 w-3 text-zinc-500" />
          <span className="text-emerald-300">{provAfter} USDC</span>
        </div>
      </div>
    </div>
  );
}

function EscrowStepRow({ step }: { step: EscrowStepTrace }) {
  const meta = STEP_LABELS[step.step] ?? { title: step.step, signer: "Stellar Signer" };
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-800/90 bg-[#09090b] px-3.5 py-2.5">
      <div className="flex items-center gap-2.5 min-w-0">
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
        <div className="min-w-0">
          <div className="text-xs font-semibold text-zinc-100">{meta.title}</div>
          <div className="truncate font-mono text-[10px] text-zinc-400">
            Signer: {meta.signer} · Tx: {step.txHash.slice(0, 14)}...{step.txHash.slice(-8)}
          </div>
        </div>
      </div>
      <a
        href={step.explorerUrl}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-[11px] text-emerald-300 hover:bg-emerald-500/20"
      >
        Stellar Expert
        <ExternalLink className="h-3 w-3" />
      </a>
    </div>
  );
}

export function EscrowTimelineCard({ result }: { result: SlaEscrowDemoResponse }) {
  return (
    <div className="overflow-hidden rounded-xl border border-zinc-800/90 bg-[#111114]">
      <EscrowHeaderBar result={result} />
      <div className="space-y-3 p-4">
        <BalanceDeltaStrip result={result} />
        <div className="space-y-2">
          {result.steps.map((step) => (
            <EscrowStepRow key={`${step.step}-${step.txHash}`} step={step} />
          ))}
        </div>
      </div>
    </div>
  );
}
