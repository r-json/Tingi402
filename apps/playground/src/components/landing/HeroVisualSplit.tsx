"use client";

import { ArrowRight, CheckCircle2, Play, QrCode, Terminal, Wallet } from "lucide-react";
import { useState } from "react";
import { DarkCodePanel } from "../code/DarkCodePanel";

const HERO_SNIPPET = `import { withTingi402 } from "@tingi402/middleware/next";

export const POST = withTingi402(
  {
    priceUsd: "0.01",
    payTo: process.env.TINGI402_PAY_TO!,
  },
  async (req) => Response.json(await scanReceipt(req))
);`;

const PHP_PER_USD = 63.5;

function VisualConnectorLine() {
  return (
    <div className="flex items-center justify-center py-1" aria-hidden>
      <div className="flex flex-col items-center">
        <span className="h-3 w-px bg-slate-300" />
        <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-[#EFF6FF] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#1D4ED8]">
          What Happens Live
        </span>
        <span className="h-3 w-px bg-[#2563EB]/40" />
      </div>
    </div>
  );
}

function FlowStepRow(props: {
  icon: typeof Terminal;
  iconCls: string;
  title: string;
  subtitle: string;
  badge: string;
  badgeCls: string;
}) {
  const Icon = props.icon;
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-900/[0.06] bg-[#F8FAFC] px-3 py-2.5">
      <div className="flex min-w-0 items-center gap-2.5">
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${props.iconCls}`}
        >
          <Icon className="h-3.5 w-3.5" />
        </span>
        <div className="min-w-0">
          <div className="truncate text-xs font-semibold text-slate-950">{props.title}</div>
          <div className="truncate text-[11px] text-slate-500">{props.subtitle}</div>
        </div>
      </div>
      <span
        className={`shrink-0 whitespace-nowrap rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${props.badgeCls}`}
      >
        {props.badge}
      </span>
    </div>
  );
}

function OutputHeaderRow({ onSimulate }: { onSimulate: () => void }) {
  return (
    <div className="flex items-center justify-between gap-2 pb-3">
      <div>
        <div className="text-xs font-semibold text-slate-950">Demo: ReceiptAI — Manila</div>
        <div className="text-[11px] text-slate-500">Every API call pays straight to you</div>
      </div>
      <button
        type="button"
        onClick={onSimulate}
        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-blue-200 bg-[#EFF6FF] px-2.5 py-1 text-[11px] font-semibold text-[#1D4ED8] transition hover:bg-blue-100"
      >
        <Play className="h-3 w-3" />
        <span>Simulate +1 Call</span>
      </button>
    </div>
  );
}

function LiveOutputCard({ calls, onSimulate }: { calls: number; onSimulate: () => void }) {
  const earnedUsd = (calls * 0.01).toFixed(2);
  const earnedPhp = (calls * 0.01 * PHP_PER_USD).toFixed(2);
  const callUnit = calls === 1 ? "call" : "calls";

  return (
    <div className="rounded-xl border border-slate-900/[0.08] bg-white p-4 shadow-card">
      <OutputHeaderRow onSimulate={onSimulate} />
      <div className="space-y-2">
        <FlowStepRow
          icon={Terminal}
          iconCls="bg-slate-900 text-white"
          title="Customer calls /api/scan-receipt"
          subtitle="Hits your 1-cent paywall automatically"
          badge="Pays $0.01"
          badgeCls="border-blue-200 bg-[#EFF6FF] text-[#1D4ED8]"
        />
        <FlowStepRow
          icon={Wallet}
          iconCls="bg-emerald-100 text-emerald-700"
          title={`Your Balance: +$${earnedUsd} (≈ ₱${earnedPhp})`}
          subtitle={`${calls} paid ${callUnit} · No credit card or gas fee`}
          badge="Instant"
          badgeCls="border-emerald-200 bg-[#ECFDF5] text-[#059669]"
        />
        <FlowStepRow
          icon={QrCode}
          iconCls="bg-amber-100 text-amber-700"
          title="Cash out to QRPh / GCash"
          subtitle="Checked by 6 safety rules before confirming"
          badge="Ready"
          badgeCls="border-slate-200 bg-white text-slate-700"
        />
      </div>
    </div>
  );
}

function CodeFooterStrip() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E293B] bg-[#0F172A]/85 px-4 py-2 font-mono text-[11px] text-slate-400">
      <span className="inline-flex items-center gap-1.5 text-slate-300">
        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />5 lines · No Stripe account needed
      </span>
      <span className="inline-flex items-center gap-1 text-sky-400">
        <span>HTTP 402</span>
        <ArrowRight className="h-3 w-3" />
        <span className="text-emerald-400">200 OK</span>
      </span>
    </div>
  );
}

export function HeroVisualSplit() {
  const [calls, setCalls] = useState(1);

  return (
    <div className="animate-fade-up" style={{ animationDelay: "80ms" }}>
      <DarkCodePanel
        filename="app/api/scan-receipt/route.ts"
        code={HERO_SNIPPET}
        lang="ts"
        footer={<CodeFooterStrip />}
      />
      <VisualConnectorLine />
      <LiveOutputCard calls={calls} onSimulate={() => setCalls((c) => c + 1)} />
    </div>
  );
}
