"use client";

import { ArrowRight, ExternalLink, Lock, RotateCcw, ShieldCheck, Terminal } from "lucide-react";
import type { SlaDemoOutcome, SlaEscrowDemoResponse } from "./types";

interface EscrowMoneyFlowCardProps {
  outcome: SlaDemoOutcome;
  running: boolean;
  result: SlaEscrowDemoResponse | null;
  onOpenRawProof: () => void;
}

function FlowNodeBox(props: {
  title: string;
  subtitle: string;
  badge: string;
  cardCls: string;
  badgeCls: string;
}) {
  return (
    <div className={`rounded-lg border p-3.5 ${props.cardCls}`}>
      <div className="text-xs font-semibold text-slate-900">{props.title}</div>
      <div className="mt-0.5 text-[11px] text-slate-500">{props.subtitle}</div>
      <div
        className={`mt-2 inline-flex rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${props.badgeCls}`}
      >
        {props.badge}
      </div>
    </div>
  );
}

function FlowArrowConnector({
  label,
  tone,
}: {
  label: string;
  tone: "slate" | "emerald" | "rose";
}) {
  const textCls =
    tone === "emerald" ? "text-emerald-700" : tone === "rose" ? "text-rose-700" : "text-slate-500";
  return (
    <div className={`flex flex-row items-center justify-center gap-1 sm:flex-col ${textCls}`}>
      <span className="whitespace-nowrap font-mono text-[10px] font-semibold">{label}</span>
      {tone === "rose" ? <RotateCcw className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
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
        className="inline-flex items-center gap-1 font-medium text-blue-700 hover:underline"
      >
        Trustless Work Viewer
        <ExternalLink className="h-3.5 w-3.5" />
      </a>
      <button
        type="button"
        onClick={onOpenRawProof}
        className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-900"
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
    ? "border-rose-200 bg-rose-50 text-rose-700"
    : "border-emerald-200 bg-emerald-50 text-emerald-700";
  const pillText = breached
    ? `HTTP ${result.apiResult.httpStatus} · SLA Breached`
    : `HTTP 200 · ${result.apiResult.elapsedMs}ms`;

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 pt-3.5 text-xs">
      <div className="flex min-w-0 items-center gap-2">
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold ${pillCls}`}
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
      cls: "border-amber-200 bg-amber-50 text-amber-800",
    };
  }
  if (!settled) {
    return { label: "Preview Path", cls: "border-slate-200 bg-slate-50 text-slate-600" };
  }
  return isHealthy
    ? { label: "Released to Provider", cls: "border-emerald-200 bg-emerald-50 text-emerald-700" }
    : { label: "Dispute Refunded to Buyer", cls: "border-rose-200 bg-rose-50 text-rose-700" };
}

function buildOutcomeNodeConfig(isHealthy: boolean) {
  if (isHealthy) {
    return {
      arrowLabel: "200 OK Release",
      arrowTone: "emerald" as const,
      title: "API Provider",
      subtitle: "Verified SHA-256",
      badge: "+$1.00 USDC",
      cardCls: "border-emerald-200 bg-emerald-50/70",
      badgeCls: "border-emerald-200 bg-emerald-50 text-emerald-700",
    };
  }
  return {
    arrowLabel: "500 Dispute Refund",
    arrowTone: "rose" as const,
    title: "Refunded to Buyer",
    subtitle: "Auto Arbiter Resolution",
    badge: "+$1.00 Returned",
    cardCls: "border-rose-200 bg-rose-50/70",
    badgeCls: "border-rose-200 bg-rose-50 text-rose-700",
  };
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
  const buyerBadge = settled && !isHealthy ? "+$1.00 Refunded" : "$1.00 USDC Deposit";
  const escrowBadge = running ? "Locked ($1.00)" : settled ? "Finalized ($1.00)" : "$1.00 USDC";
  const dest = buildOutcomeNodeConfig(isHealthy);

  return (
    <div className="mt-4 grid grid-cols-1 items-center gap-3 sm:grid-cols-[1fr_auto_1.15fr_auto_1fr]">
      <FlowNodeBox
        title="Buyer Account"
        subtitle="API Caller"
        badge={buyerBadge}
        cardCls="border-slate-200 bg-slate-50/70"
        badgeCls="border-slate-200 bg-white text-slate-700"
      />
      <FlowArrowConnector label="Lock $1.00" tone="slate" />
      <FlowNodeBox
        title="Trustless Work Escrow"
        subtitle="Soroban Smart Contract"
        badge={escrowBadge}
        cardCls="border-amber-200 bg-amber-50/50"
        badgeCls="border-amber-200 bg-amber-50 text-amber-800"
      />
      <FlowArrowConnector label={dest.arrowLabel} tone={dest.arrowTone} />
      <FlowNodeBox
        title={dest.title}
        subtitle={dest.subtitle}
        badge={dest.badge}
        cardCls={dest.cardCls}
        badgeCls={dest.badgeCls}
      />
    </div>
  );
}

export function EscrowMoneyFlowCard(props: EscrowMoneyFlowCardProps) {
  const activeOutcome = props.result ? props.result.outcome : props.outcome;
  const isHealthy = activeOutcome === "healthy";
  const settled = Boolean(props.result);
  const status = resolveFlowStatus(props.running, settled, isHealthy);

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
          <Lock className="h-4 w-4 text-slate-400" />
          Escrow Money Movement
        </span>
        <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${status.cls}`}>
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
