"use client";

import { CheckCircle2, ExternalLink, Lock, ShieldCheck } from "lucide-react";
import type { SlaDemoOutcome, SlaEscrowDemoResponse } from "./types";

interface EscrowMoneyFlowCardProps {
  outcome: SlaDemoOutcome;
  running: boolean;
  result: SlaEscrowDemoResponse | null;
}

const RAIL_TONES = {
  cobalt: { pill: "border-blue-200 bg-[#EFF6FF] text-[#1D4ED8]", stroke: "#2563EB" },
  emerald: { pill: "border-emerald-200 bg-[#ECFDF5] text-[#059669]", stroke: "#059669" },
  rose: { pill: "border-rose-200 bg-[#FFF1F2] text-[#E11D48]", stroke: "#E11D48" },
} as const;

function FlowNodeCard(props: {
  step: string;
  title: string;
  subtitle: string;
  badge: string;
  cardCls: string;
  badgeCls: string;
}) {
  return (
    <div className={`min-w-0 rounded-xl border p-4 ${props.cardCls}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-sm font-semibold text-slate-950">{props.title}</span>
        <span className="shrink-0 font-mono text-[10px] font-semibold text-slate-400">
          {props.step}
        </span>
      </div>
      <div className="mt-0.5 truncate text-xs text-slate-500">{props.subtitle}</div>
      <div
        className={`mt-3 inline-flex whitespace-nowrap rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${props.badgeCls}`}
      >
        {props.badge}
      </div>
    </div>
  );
}

function FlowArrowSvg({ stroke, running }: { stroke: string; running: boolean }) {
  return (
    <svg
      viewBox="0 0 200 18"
      preserveAspectRatio="none"
      className="mt-1 h-[18px] w-full"
      fill="none"
      aria-hidden
    >
      <path
        d="M4 16V8H190"
        stroke={stroke}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={running ? "animate-flow-dash" : ""}
      />
      <path
        d="M185 4L193 8L185 12"
        stroke={stroke}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function FlowRailBridge(props: { label: string; tone: keyof typeof RAIL_TONES; running: boolean }) {
  const style = RAIL_TONES[props.tone];
  return (
    <div className="flex flex-col items-center">
      <span
        className={`whitespace-nowrap rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold ${style.pill}`}
      >
        {props.label}
      </span>
      <FlowArrowSvg stroke={style.stroke} running={props.running} />
    </div>
  );
}

function buildDestinationConfig(isHealthy: boolean) {
  if (isHealthy) {
    return {
      arrowLabel: "API Worked (200 OK)",
      arrowTone: "emerald" as const,
      title: "You (Paid)",
      subtitle: "Developer Earnings",
      badge: "+$1.00 USDC",
      cardCls: "border-emerald-200 bg-[#ECFDF5]/70",
      badgeCls: "border-emerald-200 bg-white text-[#059669]",
    };
  }
  return {
    arrowLabel: "Server Crashed (500)",
    arrowTone: "rose" as const,
    title: "Back to Customer",
    subtitle: "Automatic Full Refund",
    badge: "$1.00 Refunded",
    cardCls: "border-rose-200 bg-[#FFF1F2]/70",
    badgeCls: "border-rose-200 bg-white text-[#E11D48]",
  };
}

function resolveStatusPill(running: boolean, settled: boolean, isHealthy: boolean) {
  if (running) {
    return {
      label: "Holding $1.00 in Vault...",
      cls: "border-amber-200 bg-[#FFFBEB] text-[#D97706]",
    };
  }
  if (!settled) {
    return { label: "Ready to Simulate", cls: "border-slate-200 bg-[#F8FAFC] text-slate-600" };
  }
  return isHealthy
    ? { label: "Paid to You (+$1.00)", cls: "border-emerald-200 bg-[#ECFDF5] text-[#059669]" }
    : { label: "Auto-Refunded ($1.00 Back)", cls: "border-rose-200 bg-[#FFF1F2] text-[#E11D48]" };
}

function CompletedVaultFooter({ result }: { result: SlaEscrowDemoResponse }) {
  const crashed = result.apiResult.disputeEligible;
  const pillCls = crashed
    ? "border-rose-200 bg-[#FFF1F2] text-[#E11D48]"
    : "border-emerald-200 bg-[#ECFDF5] text-[#059669]";

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5 text-xs">
      <span
        className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 font-semibold ${pillCls}`}
      >
        {crashed ? (
          <ShieldCheck className="h-3.5 w-3.5" />
        ) : (
          <CheckCircle2 className="h-3.5 w-3.5" />
        )}
        {crashed
          ? "Server crashed (500) — customer got $1.00 back"
          : `API delivered (200 OK in ${result.apiResult.elapsedMs}ms) — you earned +$1.00`}
      </span>
      <a
        href={result.escrowViewerUrl}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 whitespace-nowrap font-semibold text-[#2563EB] hover:text-[#1D4ED8] hover:underline"
      >
        <span>Inspect Vault on Trustless Work</span>
        <ExternalLink className="h-3.5 w-3.5" />
      </a>
    </div>
  );
}

function JourneyNodesRow(props: {
  customerBadge: string;
  vaultBadge: string;
  dest: ReturnType<typeof buildDestinationConfig>;
}) {
  return (
    <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
      <FlowNodeCard
        step="01"
        title="Customer"
        subtitle="Requests $1.00 Batch Job"
        badge={props.customerBadge}
        cardCls="border-slate-200 bg-[#F8FAFC]"
        badgeCls="border-slate-200 bg-white text-slate-800"
      />
      <FlowNodeCard
        step="02"
        title="Safe Escrow Vault ($1.00)"
        subtitle="Holds payment until job finishes"
        badge={props.vaultBadge}
        cardCls="border-amber-200 bg-[#FFFBEB]/70"
        badgeCls="border-amber-200 bg-white text-[#D97706]"
      />
      <FlowNodeCard
        step="03"
        title={props.dest.title}
        subtitle={props.dest.subtitle}
        badge={props.dest.badge}
        cardCls={props.dest.cardCls}
        badgeCls={props.dest.badgeCls}
      />
    </div>
  );
}

function MoneyJourneyDiagram(props: { running: boolean; settled: boolean; isHealthy: boolean }) {
  const dest = buildDestinationConfig(props.isHealthy);
  const customerBadge = props.settled && !props.isHealthy ? "$1.00 Returned" : "Sends $1.00";
  const vaultBadge = props.running
    ? "Holding $1.00"
    : props.settled
      ? "Completed"
      : "$1.00 Safe Hold";

  return (
    <div className="mt-5">
      <div className="mb-1 hidden grid-cols-2 gap-8 px-[16%] md:grid">
        <FlowRailBridge label="Lock $1.00" tone="cobalt" running={props.running} />
        <FlowRailBridge label={dest.arrowLabel} tone={dest.arrowTone} running={props.running} />
      </div>
      <JourneyNodesRow customerBadge={customerBadge} vaultBadge={vaultBadge} dest={dest} />
    </div>
  );
}

export function EscrowMoneyFlowCard(props: EscrowMoneyFlowCardProps) {
  const activeOutcome = props.result ? props.result.outcome : props.outcome;
  const isHealthy = activeOutcome === "healthy";
  const settled = Boolean(props.result);
  const status = resolveStatusPill(props.running, settled, isHealthy);

  return (
    <section className="rounded-2xl border border-slate-900/[0.08] bg-white p-5 shadow-card sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-950">
          <Lock className="h-4 w-4 text-[#2563EB]" />
          <span>Money Journey</span>
        </span>
        <span
          className={`whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${status.cls}`}
        >
          {status.label}
        </span>
      </div>
      <MoneyJourneyDiagram running={props.running} settled={settled} isHealthy={isHealthy} />
      {props.result && <CompletedVaultFooter result={props.result} />}
    </section>
  );
}
