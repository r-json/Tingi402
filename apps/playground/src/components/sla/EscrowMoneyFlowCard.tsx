"use client";

import { CheckCircle2, ExternalLink, Lock, ShieldCheck } from "lucide-react";
import type { SlaDemoOutcome, SlaEscrowDemoResponse } from "./types";

interface EscrowMoneyFlowCardProps {
  outcome: SlaDemoOutcome;
  running: boolean;
  result: SlaEscrowDemoResponse | null;
}

const RAIL_TONES = {
  orange: { pill: "border-[#FA5D19]/30 bg-[#FFF3ED] text-[#C2410C]", stroke: "#FA5D19" },
  emerald: { pill: "border-emerald-200 bg-emerald-50 text-emerald-700", stroke: "#10B981" },
  rose: { pill: "border-rose-200 bg-rose-50 text-rose-700", stroke: "#F43F5E" },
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
    <div className={`min-w-0 rounded-xl border p-3.5 ${props.cardCls}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-xs font-semibold text-[#0A0A0A] sm:text-sm">
          {props.title}
        </span>
        <span className="shrink-0 font-mono text-[10px] font-semibold text-neutral-400">
          {props.step}
        </span>
      </div>
      <div className="mt-0.5 truncate text-[11px] text-[#52525B]">{props.subtitle}</div>
      <div
        className={`mt-2.5 inline-flex whitespace-nowrap rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${props.badgeCls}`}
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
        className={`whitespace-nowrap rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold ${style.pill}`}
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
      arrowLabel: "200 OK · Release",
      arrowTone: "emerald" as const,
      title: "Your Earnings",
      subtitle: "Developer Balance",
      badge: "+$1.00 USDC",
      cardCls: "border-emerald-200 bg-emerald-50/70",
      badgeCls: "border-emerald-200 bg-white text-emerald-700",
    };
  }
  return {
    arrowLabel: "500 Crash · Refund",
    arrowTone: "rose" as const,
    title: "Refunded to Caller",
    subtitle: "Automatic Full Return",
    badge: "$1.00 Returned",
    cardCls: "border-rose-200 bg-rose-50/70",
    badgeCls: "border-rose-200 bg-white text-rose-700",
  };
}

function resolveStatusPill(running: boolean, settled: boolean, isHealthy: boolean) {
  if (running) {
    return {
      label: "Holding $1.00 in Vault...",
      cls: "border-amber-200 bg-amber-50 text-amber-700",
    };
  }
  if (!settled) {
    return { label: "Ready to Simulate", cls: "border-neutral-200 bg-[#FAFAFA] text-[#52525B]" };
  }
  return isHealthy
    ? { label: "Paid to You (+$1.00)", cls: "border-emerald-200 bg-emerald-50 text-emerald-700" }
    : { label: "Auto-Refunded ($1.00)", cls: "border-rose-200 bg-rose-50 text-rose-700" };
}

function VaultProofLinks({ result }: { result: SlaEscrowDemoResponse }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {result.registryAttestation?.explorerUrl && (
        <a
          href={result.registryAttestation.explorerUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 whitespace-nowrap font-semibold text-emerald-700 hover:underline"
        >
          <span>Verify SLA Attestation</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      )}
      <a
        href={result.escrowViewerUrl}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 whitespace-nowrap font-semibold text-[#FA5D19] hover:text-[#E04D0E] hover:underline"
      >
        <span>Inspect Vault</span>
        <ExternalLink className="h-3.5 w-3.5" />
      </a>
    </div>
  );
}

function CompletedVaultFooter({ result }: { result: SlaEscrowDemoResponse }) {
  const crashed = result.apiResult.disputeEligible;
  const pillCls = crashed
    ? "border-rose-200 bg-rose-50 text-rose-700"
    : "border-emerald-200 bg-emerald-50 text-emerald-700";

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-dashed border-neutral-200 pt-3.5 text-xs">
      <span
        className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 font-semibold ${pillCls}`}
      >
        {crashed ? (
          <ShieldCheck className="h-3.5 w-3.5" />
        ) : (
          <CheckCircle2 className="h-3.5 w-3.5" />
        )}
        {crashed
          ? "Server crashed (500) — caller got $1.00 back"
          : `API delivered (200 OK in ${result.apiResult.elapsedMs}ms) — earned +$1.00`}
      </span>
      <VaultProofLinks result={result} />
    </div>
  );
}

function JourneyNodesRow(props: {
  callerBadge: string;
  vaultBadge: string;
  dest: ReturnType<typeof buildDestinationConfig>;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <FlowNodeCard
        step="01"
        title="Caller"
        subtitle="Starts $1.00 Batch Job"
        badge={props.callerBadge}
        cardCls="border-neutral-200 bg-[#FAFAFA]"
        badgeCls="border-neutral-200 bg-white text-[#0A0A0A]"
      />
      <FlowNodeCard
        step="02"
        title="Safe Vault ($1.00)"
        subtitle="Holds funds during job"
        badge={props.vaultBadge}
        cardCls="border-amber-200 bg-amber-50/70"
        badgeCls="border-amber-200 bg-white text-amber-700"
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

export function EscrowMoneyFlowCard(props: EscrowMoneyFlowCardProps) {
  const activeOutcome = props.result ? props.result.outcome : props.outcome;
  const isHealthy = activeOutcome === "healthy";
  const settled = Boolean(props.result);
  const status = resolveStatusPill(props.running, settled, isHealthy);
  const dest = buildDestinationConfig(isHealthy);
  const callerBadge = settled && !isHealthy ? "$1.00 Returned" : "Locks $1.00";
  const vaultBadge = props.running ? "Holding $1.00" : settled ? "Completed" : "$1.00 Protected";

  return (
    <section className="rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#0A0A0A]">
          <Lock className="h-4 w-4 text-[#FA5D19]" />
          <span>Money Journey</span>
        </span>
        <span
          className={`whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${status.cls}`}
        >
          {status.label}
        </span>
      </div>
      <div className="mt-4">
        <div className="mb-1 hidden grid-cols-2 gap-6 px-[15%] sm:grid">
          <FlowRailBridge label="Lock $1.00" tone="orange" running={props.running} />
          <FlowRailBridge label={dest.arrowLabel} tone={dest.arrowTone} running={props.running} />
        </div>
        <JourneyNodesRow callerBadge={callerBadge} vaultBadge={vaultBadge} dest={dest} />
      </div>
      {props.result && <CompletedVaultFooter result={props.result} />}
    </section>
  );
}
