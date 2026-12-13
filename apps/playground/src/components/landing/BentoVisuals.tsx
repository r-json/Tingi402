import { ArrowRight, CheckCircle2, Lock, RotateCcw, ShieldAlert, ShieldCheck } from "lucide-react";

export function X402MiniDiagram() {
  return (
    <div className="rounded-xl border border-slate-900/[0.07] bg-[#F5F7FA] p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-1.5 font-mono text-[11px]">
        <span className="whitespace-nowrap rounded-md border border-slate-200 bg-white px-2 py-1 font-semibold text-slate-800">
          POST /api
        </span>
        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
        <span className="whitespace-nowrap rounded-md border border-amber-200 bg-[#FFFBEB] px-2 py-1 font-semibold text-[#D97706]">
          402
        </span>
        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
        <span className="whitespace-nowrap rounded-md border border-blue-200 bg-[#EFF6FF] px-2 py-1 font-semibold tabular-nums text-[#2563EB]">
          $0.01 USDC
        </span>
        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
        <span className="whitespace-nowrap rounded-md border border-emerald-200 bg-[#ECFDF5] px-2 py-1 font-semibold text-[#059669]">
          200 OK
        </span>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-2.5 text-[11px]">
        <span className="font-mono text-slate-500">Reflector SEP-40 FX</span>
        <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold">
          <span className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-slate-700">
            PHP · BRL · MXN
          </span>
          <span className="rounded border border-blue-200 bg-[#EFF6FF] px-1.5 py-0.5 text-[#1D4ED8]">
            0 XLM Gas
          </span>
        </div>
      </div>
    </div>
  );
}

export function SlaEscrowMiniDiagram() {
  return (
    <div className="space-y-2 rounded-xl border border-slate-900/[0.07] bg-[#F5F7FA] p-3.5 font-mono text-[11px]">
      <div className="flex items-center justify-between rounded-lg border border-amber-200 bg-[#FFFBEB] px-2.5 py-1.5 text-[#D97706]">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <Lock className="h-3.5 w-3.5" />
          Trustless Work Soroban Escrow
        </span>
        <span className="whitespace-nowrap font-semibold tabular-nums">$1.00 Locked</span>
      </div>
      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        <div className="rounded-lg border border-emerald-200 bg-[#ECFDF5] px-2.5 py-2 text-[#059669]">
          <div className="flex items-center gap-1 font-semibold">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            <span>200 OK + SHA-256</span>
          </div>
          <div className="mt-0.5 text-[10px] text-emerald-800">Release $1.00 → Provider</div>
        </div>
        <div className="rounded-lg border border-rose-200 bg-[#FFF1F2] px-2.5 py-2 text-[#E11D48]">
          <div className="flex items-center gap-1 font-semibold">
            <RotateCcw className="h-3.5 w-3.5 shrink-0" />
            <span>500 Crash / Timeout</span>
          </div>
          <div className="mt-0.5 text-[10px] text-rose-800">Auto-Refund $1.00 → Caller</div>
        </div>
      </div>
    </div>
  );
}

const SHIELD_CHECKS = ["Payer", "Dest", "Asset", "Amt", "Memo", "TTL"] as const;

export function CashoutMiniDiagram() {
  return (
    <div className="space-y-2.5 rounded-xl border border-slate-900/[0.07] bg-[#F5F7FA] p-3.5 font-mono text-[11px]">
      <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
        <span className="whitespace-nowrap font-semibold tabular-nums text-slate-900">
          $5.00 USDC
        </span>
        <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
        <span className="whitespace-nowrap font-semibold tabular-nums text-[#059669]">
          ₱317.57 PHP
        </span>
      </div>
      <div className="grid grid-cols-6 gap-1">
        {SHIELD_CHECKS.map((label) => (
          <div key={label} className="space-y-1 text-center">
            <div className="h-1.5 rounded-full bg-emerald-500" />
            <span className="block text-[9px] text-slate-500">{label}</span>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between gap-2 pt-0.5 text-[10px]">
        <span className="inline-flex items-center gap-1 font-semibold text-[#059669]">
          <ShieldCheck className="h-3.5 w-3.5" />
          6/6 XDR Guard
        </span>
        <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-rose-200 bg-[#FFF1F2] px-2 py-0.5 font-semibold text-[#E11D48]">
          <ShieldAlert className="h-3 w-3" />
          Memo Tamper Blocked
        </span>
      </div>
    </div>
  );
}
