import { ArrowRight, CheckCircle2, Lock, RotateCcw, ShieldAlert, ShieldCheck } from "lucide-react";

export function Step1PreviewVisual() {
  return (
    <div className="space-y-2 rounded-xl border border-slate-900/[0.07] bg-[#F8FAFC] p-3.5 text-xs">
      <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2">
        <span className="font-medium text-slate-700">Customer tries API</span>
        <span className="whitespace-nowrap rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-800">
          Locked ($0.01)
        </span>
      </div>
      <div className="flex items-center justify-between gap-2 rounded-lg border border-blue-200/80 bg-[#EFF6FF] px-3 py-2">
        <span className="font-medium text-[#1D4ED8]">Clicks Pay $0.01</span>
        <span className="whitespace-nowrap font-mono text-[10px] font-semibold text-[#2563EB]">
          No card · $0 fee
        </span>
      </div>
      <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-[#ECFDF5] px-3 py-2">
        <span className="font-semibold text-emerald-900">API unlocks answer</span>
        <span className="whitespace-nowrap font-mono text-[10px] font-semibold tabular-nums text-[#059669]">
          +$0.01 (≈ ₱0.64)
        </span>
      </div>
    </div>
  );
}

export function Step2PreviewVisual() {
  return (
    <div className="space-y-2 rounded-xl border border-slate-900/[0.07] bg-[#F8FAFC] p-3.5 text-xs">
      <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-[#FFFBEB] px-3 py-2 text-amber-900">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <Lock className="h-3.5 w-3.5 text-amber-700" />
          Safe Escrow Vault
        </span>
        <span className="whitespace-nowrap font-mono text-[11px] font-semibold tabular-nums">
          $1.00 held
        </span>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div className="rounded-lg border border-emerald-200 bg-[#ECFDF5] p-2.5 text-[#059669]">
          <div className="flex items-center gap-1 font-semibold">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            <span>API Works</span>
          </div>
          <div className="mt-0.5 text-[11px] text-emerald-800">You get +$1.00</div>
        </div>
        <div className="rounded-lg border border-rose-200 bg-[#FFF1F2] p-2.5 text-[#E11D48]">
          <div className="flex items-center gap-1 font-semibold">
            <RotateCcw className="h-3.5 w-3.5 shrink-0" />
            <span>Server Crashes</span>
          </div>
          <div className="mt-0.5 text-[11px] text-rose-800">Customer refunded</div>
        </div>
      </div>
    </div>
  );
}

const SAFETY_BARS = ["Wallet", "Vault", "USDC", "Amount", "Order ID", "Valid"] as const;

export function Step3PreviewVisual() {
  return (
    <div className="space-y-2.5 rounded-xl border border-slate-900/[0.07] bg-[#F8FAFC] p-3.5 text-xs">
      <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono font-semibold tabular-nums">
        <span className="whitespace-nowrap text-slate-900">$5.00 USDC</span>
        <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
        <span className="whitespace-nowrap text-[#059669]">₱317.57 PHP</span>
      </div>
      <div className="grid grid-cols-6 gap-1">
        {SAFETY_BARS.map((label) => (
          <div key={label} className="space-y-1 text-center">
            <div className="h-1.5 rounded-full bg-emerald-500" />
            <span className="block truncate text-[9px] font-medium text-slate-500">{label}</span>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px]">
        <span className="inline-flex items-center gap-1 font-semibold text-[#059669]">
          <ShieldCheck className="h-3.5 w-3.5" />
          6/6 Safety Checks
        </span>
        <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-rose-200 bg-[#FFF1F2] px-2 py-0.5 text-[10px] font-semibold text-[#E11D48]">
          <ShieldAlert className="h-3 w-3" />
          Blocks Hacked ID
        </span>
      </div>
    </div>
  );
}
