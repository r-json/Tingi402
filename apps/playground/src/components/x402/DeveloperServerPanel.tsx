"use client";

import { CheckCircle2, Code2, ExternalLink, RefreshCw, Wallet } from "lucide-react";
import { CodeSnippetPanel } from "../CodeSnippetPanel";
import type { RawProofBundle } from "../console/types";
import { UnderTheHoodDrawer } from "../console/UnderTheHoodDrawer";
import type { GaianRateUi } from "../gaian/types";
import type { PaidExecutionState, ReflectorOraclePayload } from "./types";

interface DeveloperServerPanelProps {
  oracle: ReflectorOraclePayload | null;
  oracleLoading: boolean;
  oracleError: string | null;
  phpRate: GaianRateUi | null;
  payTo: string;
  network: string;
  paidResult: PaidExecutionState | null;
  proof: RawProofBundle | null;
  onRefreshOracle: () => void;
}

interface FxChip {
  code: string;
  value: string;
}

function buildFxChips(
  oracle: ReflectorOraclePayload | null,
  phpRate: GaianRateUi | null
): FxChip[] {
  const chips: FxChip[] = [];
  if (phpRate?.exchangeRate) {
    const php = Number(phpRate.exchangeRate);
    if (Number.isFinite(php)) chips.push({ code: "PHP", value: `₱${(0.01 * php).toFixed(2)}` });
  }
  for (const fx of oracle?.fxReference ?? []) {
    if (fx.unitsPerUsd === null) continue;
    chips.push({ code: fx.asset, value: (0.01 * fx.unitsPerUsd).toFixed(3) });
  }
  if (oracle?.xlmAmount) {
    chips.push({ code: "XLM", value: Number(oracle.xlmAmount).toFixed(3) });
  }
  return chips;
}

function OracleActionControls(props: {
  contractId?: string;
  loading: boolean;
  onRefresh: () => void;
}) {
  return (
    <div className="flex items-center gap-1">
      {props.contractId && (
        <a
          href={`https://stellar.expert/explorer/testnet/contract/${props.contractId}`}
          target="_blank"
          rel="noreferrer"
          title="Verify live exchange rate on Reflector Oracle"
          className="rounded p-1 text-slate-400 transition hover:bg-white hover:text-slate-800"
        >
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      )}
      <button
        type="button"
        onClick={props.onRefresh}
        disabled={props.loading}
        title="Refresh live rates"
        className="rounded p-1 text-slate-400 transition hover:bg-white hover:text-slate-800 disabled:opacity-50"
      >
        <RefreshCw className={`h-3.5 w-3.5 ${props.loading ? "animate-spin" : ""}`} />
      </button>
    </div>
  );
}

function LiveRatesBar(props: {
  chips: FxChip[];
  contractId?: string;
  oracleLoading: boolean;
  oracleError: string | null;
  onRefreshOracle: () => void;
}) {
  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-medium text-slate-500">Live $0.01 value:</span>
        {props.chips.map((chip) => (
          <span
            key={chip.code}
            className="whitespace-nowrap rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono text-[11px] tabular-nums text-slate-700"
          >
            <strong className="font-semibold text-slate-900">{chip.code}</strong> {chip.value}
          </span>
        ))}
        {props.oracleError && (
          <span className="text-[11px] text-amber-700">({props.oracleError})</span>
        )}
      </div>
      <OracleActionControls
        contractId={props.contractId}
        loading={props.oracleLoading}
        onRefresh={props.onRefreshOracle}
      />
    </div>
  );
}

function EarningsStatusHeadline({ settled }: { settled: boolean }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        {settled ? (
          <CheckCircle2 className="h-4 w-4 text-[#059669]" />
        ) : (
          <Wallet className="h-4 w-4 text-[#2563EB]" />
        )}
        <span className="text-xs font-semibold text-slate-950">
          {settled ? "+$0.01 USDC received into your balance" : "Waiting for a $0.01 API call"}
        </span>
      </div>
      <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-slate-700">
        {settled ? "Settled · $0 gas" : "Price: $0.01 / call"}
      </span>
    </div>
  );
}

function EarningsStatusCard(props: {
  paidResult: PaidExecutionState | null;
  oracle: ReflectorOraclePayload | null;
  phpRate: GaianRateUi | null;
  oracleLoading: boolean;
  oracleError: string | null;
  onRefreshOracle: () => void;
}) {
  const chips = buildFxChips(props.oracle, props.phpRate);
  const settled = Boolean(props.paidResult);

  return (
    <div
      className={`rounded-xl border p-4 transition ${
        settled ? "border-emerald-200 bg-[#ECFDF5]/70" : "border-slate-900/[0.08] bg-[#F8FAFC]"
      }`}
    >
      <EarningsStatusHeadline settled={settled} />
      <LiveRatesBar
        chips={chips}
        contractId={props.oracle?.quote.contractId}
        oracleLoading={props.oracleLoading}
        oracleError={props.oracleError}
        onRefreshOracle={props.onRefreshOracle}
      />
    </div>
  );
}

function ServerCardHeader() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
      <div className="flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 text-white">
          <Code2 className="h-4 w-4" />
        </span>
        <div>
          <h2 className="text-sm font-semibold text-slate-950">What You (The Developer) See</h2>
          <p className="text-[11px] text-slate-500">Live earnings &amp; your 5-line API code</p>
        </div>
      </div>
      <span className="rounded-md border border-slate-200 bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-slate-600">
        Your API Server
      </span>
    </div>
  );
}

export function DeveloperServerPanel(props: DeveloperServerPanelProps) {
  return (
    <section className="flex flex-col space-y-4 rounded-2xl border border-slate-900/[0.08] bg-white p-5 shadow-card sm:p-6">
      <ServerCardHeader />
      <EarningsStatusCard
        paidResult={props.paidResult}
        oracle={props.oracle}
        phpRate={props.phpRate}
        oracleLoading={props.oracleLoading}
        oracleError={props.oracleError}
        onRefreshOracle={props.onRefreshOracle}
      />
      <div className="overflow-hidden rounded-xl border border-[#1E293B]">
        <CodeSnippetPanel mode="x402" priceUsd="0.01" payTo={props.payTo} network={props.network} />
      </div>
      <UnderTheHoodDrawer
        title="Inspect Raw HTTP 402 & Stellar Proof"
        subtitle="Under the Hood (For Judges & Devs) · Headers, Soroban auth & JSON"
        proof={props.proof}
      />
    </section>
  );
}
