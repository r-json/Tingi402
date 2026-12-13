"use client";

import { ExternalLink, Lock, ShieldCheck, Terminal } from "lucide-react";
import type { SlaDemoOutcome, SlaEscrowDemoResponse } from "./types";

interface EscrowMoneyFlowCardProps {
  outcome: SlaDemoOutcome;
  running: boolean;
  result: SlaEscrowDemoResponse | null;
  onOpenRawProof: () => void;
}

const RAIL_TONES = {
  cobalt: { pill: "border-blue-200 bg-[#EFF6FF] text-[#1D4ED8]", stroke: "#2563EB" },
  emerald: { pill: "border-emerald-200 bg-[#ECFDF5] text-[#059669]", stroke: "#059669" },
  rose: { pill: "border-rose-200 bg-[#FFF1F2] text-[#E11D48]", stroke: "#E11D48" },
} as const;

function FlowNodeBox(props: {
  step: string;
  title: string;
  subtitle: string;
  badge: string;
  cardCls: string;
  badgeCls: string;
}) {
  return (
    <div className={`min-w-0 rounded-xl border p-3.5 ${props.cardCls}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-xs font-semibold text-slate-950">{props.title}</span>
        <span className="shrink-0 font-mono text-[10px] text-slate-400">{props.step}</span>
      </div>
      <div className="mt-0.5 truncate text-[11px] text-slate-500">{props.subtitle}</div>
      <div
        className={`mt-2.5 inline-flex whitespace-nowrap rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${props.badgeCls}`}
      >
        {props.badge}
      </div>
    </div>
  );
}

function FlowArrowSvg({ stroke, running }: { stroke: string; running: boolean }) {
  return (
    <svg
      viewBox="0 0 180 18"
      preserveAspectRatio="none"
      className="mt-1 h-[18px] w-full"
      fill="none"
      aria-hidden
    >
      <path
        d="M4 16V8H172"
        stroke={stroke}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={running ? "animate-flow-dash" : ""}
      />
      <path
        d="M167 4L174 8L167 12"
        stroke={stroke}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function FlowRailSpan(props: { label: string; tone: keyof typeof RAIL_TONES; running: boolean }) {
  const styles = RAIL_TONES[props.tone];
  return (
    <div className="relative flex flex-col items-center">
      <span
        className={`relative z-10 whitespace-nowrap rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${styles.pill}`}
      >
        {props.label}
      </span>
      <FlowArrowSvg stroke={styles.stroke} running={props.running} />
    </div>
  );
}

function SettledProofLinks({
  escrowViewerUrl,
  onOpenRawProof,
}: {
  escrowViewerUrl: string;
  onOpenRawProof: () => void;
}) {
  return (
    <div className="flex items-center gap-3">
      <a
        href={escrowViewerUrl}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 font-semibold text-[#2563EB] hover:text-[#1D4ED8] hover:underline"
      >
        Trustless Work Viewer
        <ExternalLink className="h-3.5 w-3.5" />
      </a>
      <button
        type="button"
        onClick={onOpenRawProof}
        className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-950"
      >
        <Terminal className="h-3.5 w-3.5" />
        Raw Proof
      </button>
    </div>
  );
}

function SettledProofStrip({
  result,
  onOpenRawProof,
}: {
  result: SlaEscrowDemoResponse;
  onOpenRawProof: () => void;
}) {
  const breached = result.apiResult.disputeEligible;
  const pillCls = breached
    ? "border-rose-200 bg-[#FFF1F2] text-[#E11D48]"
    : "border-emerald-200 bg-[#ECFDF5] text-[#059669]";
  const pillText = breached
    ? `HTTP ${result.apiResult.httpStatus} · SLA Breached`
    : `HTTP 200 · ${result.apiResult.elapsedMs}ms`;

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 pt-3.5 text-xs">
      <div className="flex min-w-0 items-center gap-2">
        <span
          className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold ${pillCls}`}
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          {pillText}
        </span>
        {result.apiResult.outputSha256 && (
          <span
            className="truncate font-mono text-[11px] text-slate-500"
            title={result.apiResult.outputSha256}
          >
            SHA-256: {result.apiResult.outputSha256.slice(0, 14)}...
          </span>
        )}
      </div>
      <SettledProofLinks escrowViewerUrl={result.escrowViewerUrl} onOpenRawProof={onOpenRawProof} />
    </div>
  );
}

function resolveFlowStatus(running: boolean, settled: boolean, isHealthy: boolean) {
  if (running) {
    return {
      label: "Locked in Soroban Escrow",
      cls: "border-amber-200 bg-[#FFFBEB] text-[#D97706]",
    };
  }
  if (!settled) {
    return { label: "Preview Path", cls: "border-slate-200 bg-slate-50 text-slate-600" };
  }
  return isHealthy
    ? { label: "Released to Provider", cls: "border-emerald-200 bg-[#ECFDF5] text-[#059669]" }
    : { label: "Dispute Refunded", cls: "border-rose-200 bg-[#FFF1F2] text-[#E11D48]" };
}

function buildOutcomeNodeConfig(isHealthy: boolean) {
  if (isHealthy) {
    return {
      arrowLabel: "200 OK Release",
      arrowTone: "emerald" as const,
      title: "API Provider",
      subtitle: "Verified SHA-256",
      badge: "+$1.00 USDC",
      cardCls: "border-emerald-200/90 bg-[#ECFDF5]/70",
      badgeCls: "border-emerald-200 bg-white text-[#059669]",
    };
  }
  return {
    arrowLabel: "500 Dispute Refund",
    arrowTone: "rose" as const,
    title: "Buyer Refunded",
    subtitle: "Arbiter Auto-Resolve",
    badge: "+$1.00 Returned",
    cardCls: "border-rose-200/90 bg-[#FFF1F2]/70",
    badgeCls: "border-rose-200 bg-white text-[#E11D48]",
  };
}

function FlowNodesRow(props: {
  buyerBadge: string;
  escrowBadge: string;
  dest: ReturnType<typeof buildOutcomeNodeConfig>;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <FlowNodeBox
        step="01"
        title="Buyer Account"
        subtitle="API Caller"
        badge={props.buyerBadge}
        cardCls="border-slate-200 bg-[#F5F7FA]"
        badgeCls="border-slate-200 bg-white text-slate-800"
      />
      <FlowNodeBox
        step="02"
        title="Trustless Work"
        subtitle="Soroban Escrow"
        badge={props.escrowBadge}
        cardCls="border-amber-200/90 bg-[#FFFBEB]/70"
        badgeCls="border-amber-200 bg-white text-[#D97706]"
      />
      <FlowNodeBox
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

function FlowDiagramGrid({
  running,
  settled,
  isHealthy,
}: {
  running: boolean;
  settled: boolean;
  isHealthy: boolean;
}) {
  const buyerBadge = settled && !isHealthy ? "+$1.00 Refunded" : "$1.00 Deposit";
  const escrowBadge = running ? "$1.00 Locked" : settled ? "$1.00 Finalized" : "$1.00 Escrow";
  const dest = buildOutcomeNodeConfig(isHealthy);

  return (
    <div className="mt-4">
      <div className="mb-1 hidden grid-cols-2 gap-6 px-[15%] sm:grid">
        <FlowRailSpan label="Lock $1.00" tone="cobalt" running={running} />
        <FlowRailSpan label={dest.arrowLabel} tone={dest.arrowTone} running={running} />
      </div>
      <FlowNodesRow buyerBadge={buyerBadge} escrowBadge={escrowBadge} dest={dest} />
    </div>
  );
}

export function EscrowMoneyFlowCard(props: EscrowMoneyFlowCardProps) {
  const activeOutcome = props.result ? props.result.outcome : props.outcome;
  const isHealthy = activeOutcome === "healthy";
  const settled = Boolean(props.result);
  const status = resolveFlowStatus(props.running, settled, isHealthy);

  return (
    <section className="rounded-xl border border-slate-900/[0.08] bg-white p-5 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
          <Lock className="h-4 w-4 text-[#2563EB]" />
          Escrow Money Movement
        </span>
        <span
          className={`whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${status.cls}`}
        >
          {status.label}
        </span>
      </div>
      <FlowDiagramGrid running={props.running} settled={settled} isHealthy={isHealthy} />
      {props.result && (
        <SettledProofStrip result={props.result} onOpenRawProof={props.onOpenRawProof} />
      )}
    </section>
  );
}
