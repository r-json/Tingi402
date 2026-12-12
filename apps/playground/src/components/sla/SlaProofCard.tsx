"use client";

import { AlertOctagon, Fingerprint, ShieldCheck } from "lucide-react";
import type { SlaEscrowDemoResponse } from "./types";

function Sha256ProofBox({ hash }: { hash: string }) {
  return (
    <div className="mt-3 rounded-lg border border-zinc-800 bg-[#09090b] p-3">
      <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
        <Fingerprint className="h-3.5 w-3.5 text-emerald-400" />
        Canonical SHA-256 Output Proof (Stamped On-Chain)
      </div>
      <div className="mt-1 break-all font-mono text-xs text-emerald-300">{hash}</div>
    </div>
  );
}

export function SlaProofCard({ result }: { result: SlaEscrowDemoResponse }) {
  const breached = result.apiResult.disputeEligible;
  const borderCls = breached
    ? "border-amber-500/40 bg-amber-950/15"
    : "border-emerald-500/40 bg-emerald-950/15";
  const headline = breached
    ? `SLA Breached (HTTP ${result.apiResult.httpStatus}) — Dispute Refund Executed`
    : `SLA Fulfilled (HTTP ${result.apiResult.httpStatus} in ${result.apiResult.elapsedMs}ms / 15,000ms)`;

  return (
    <div className={`rounded-xl border p-4 ${borderCls}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {breached ? (
            <AlertOctagon className="h-4 w-4 text-amber-400" />
          ) : (
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
          )}
          <span className="text-xs font-semibold text-zinc-100">{headline}</span>
        </div>
        <span className="rounded bg-zinc-900 px-2 py-0.5 font-mono text-[11px] text-zinc-300">
          {result.apiResult.slaStatus}
        </span>
      </div>
      {result.apiResult.outputSha256 && <Sha256ProofBox hash={result.apiResult.outputSha256} />}
      <pre className="mt-3 max-h-44 overflow-auto rounded-lg border border-zinc-800 bg-[#09090b] p-3 font-mono text-[11px] text-zinc-300">
        {JSON.stringify(result.apiResult.body, null, 2)}
      </pre>
    </div>
  );
}
