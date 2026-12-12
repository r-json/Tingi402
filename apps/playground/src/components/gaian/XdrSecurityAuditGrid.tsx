"use client";

import { CheckCircle2, ShieldAlert, ShieldCheck, XCircle } from "lucide-react";
import type { GaianAuditUi, GaianCheckUi, GaianVerifyResponse } from "./types";

function CheckRowCard({ check }: { check: GaianCheckUi }) {
  return (
    <div
      className={`rounded-lg border p-3 text-xs ${
        check.passed
          ? "border-emerald-500/30 bg-emerald-500/5"
          : "border-rose-500/40 bg-rose-500/10"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold text-zinc-100">{check.label}</span>
        {check.passed ? (
          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" /> PASS
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-rose-300">
            <XCircle className="h-3.5 w-3.5" /> BLOCKED
          </span>
        )}
      </div>
      <p className="mt-1 text-[11px] text-zinc-400">{check.detail}</p>
      <div className="mt-2 space-y-0.5 font-mono text-[10px] text-zinc-400">
        <div className="truncate">
          <span className="text-zinc-500">Expected:</span> {check.expected}
        </div>
        <div className={`truncate ${check.passed ? "text-zinc-300" : "text-rose-200"}`}>
          <span className="text-zinc-500">Actual:</span> {check.actual}
        </div>
      </div>
    </div>
  );
}

function AuditVerdictBanner({ audit }: { audit: GaianAuditUi }) {
  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-4 py-3 ${
        audit.ok
          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
          : "border-rose-500/50 bg-rose-500/15 text-rose-200"
      }`}
    >
      <div className="flex items-center gap-2 text-xs font-semibold">
        {audit.ok ? (
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
        ) : (
          <ShieldAlert className="h-4 w-4 text-rose-400" />
        )}
        <span>{audit.summary}</span>
      </div>
      <span className="font-mono text-[10px] opacity-80">
        ops={audit.operationCount} ({audit.operationType})
      </span>
    </div>
  );
}

export function XdrSecurityAuditGrid({ result }: { result: GaianVerifyResponse }) {
  const audit = result.audit;
  if (!audit) return null;

  return (
    <div className="space-y-4 rounded-xl border border-zinc-800/90 bg-[#111114] p-5">
      <AuditVerdictBanner audit={audit} />
      {result.tamper && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-950/30 px-3.5 py-2 font-mono text-[11px] text-rose-200">
          Tamper Simulation Active: memo mutated &quot;{result.tamper.originalMemo}&quot; → &quot;
          {result.tamper.tamperedMemo}&quot; — Tingi402 refused to sign!
        </div>
      )}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {Object.entries(audit.checks).map(([key, check]) => (
          <CheckRowCard key={key} check={check} />
        ))}
      </div>
      {result.candidateXdr && (
        <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            Decoded Stellar Deposit XDR (Base64 · Hash: {audit.txHash?.slice(0, 16) ?? "n/a"}...)
          </div>
          <p className="mt-1 break-all font-mono text-[10px] text-zinc-400">
            {result.candidateXdr.slice(0, 180)}...
          </p>
        </div>
      )}
    </div>
  );
}
