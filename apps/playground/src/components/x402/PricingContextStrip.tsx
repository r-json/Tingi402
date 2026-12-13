"use client";

import { ExternalLink, RefreshCw } from "lucide-react";
import type { GaianRateUi } from "../gaian/types";
import type { ReflectorOraclePayload } from "./types";

interface PricingContextStripProps {
  oracle: ReflectorOraclePayload | null;
  phpRate: GaianRateUi | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
}

interface FxChipItem {
  code: string;
  rate: string;
}

function buildFxChips(
  oracle: ReflectorOraclePayload | null,
  phpRate: GaianRateUi | null
): FxChipItem[] {
  const chips: FxChipItem[] = [];
  if (phpRate?.exchangeRate) {
    const phpNum = Number(phpRate.exchangeRate);
    chips.push({
      code: "PHP",
      rate: Number.isFinite(phpNum) ? phpNum.toFixed(2) : phpRate.exchangeRate,
    });
  }
  for (const fx of oracle?.fxReference ?? []) {
    if (fx.unitsPerUsd === null) continue;
    chips.push({ code: fx.asset, rate: fx.unitsPerUsd.toFixed(2) });
  }
  return chips;
}

function OracleStripActions({
  contractId,
  loading,
  onRefresh,
}: {
  contractId?: string;
  loading: boolean;
  onRefresh: () => void;
}) {
  return (
    <>
      {contractId && (
        <a
          href={`https://stellar.expert/explorer/testnet/contract/${contractId}`}
          target="_blank"
          rel="noreferrer"
          title="Inspect Reflector SEP-40 oracle contract on Stellar Expert"
          className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      )}
      <button
        type="button"
        onClick={onRefresh}
        disabled={loading}
        title="Refresh Reflector SEP-40 quote"
        className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
      >
        <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
      </button>
    </>
  );
}

function FxChipStrip({
  chips,
  contractId,
  loading,
  onRefresh,
}: {
  chips: FxChipItem[];
  contractId?: string;
  loading: boolean;
  onRefresh: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {chips.map((chip) => (
        <span
          key={chip.code}
          title={`1 USD ≈ ${chip.rate} ${chip.code}`}
          className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] tabular-nums text-slate-600"
        >
          <span className="font-semibold text-slate-700">{chip.code}</span> {chip.rate}
        </span>
      ))}
      <OracleStripActions contractId={contractId} loading={loading} onRefresh={onRefresh} />
    </div>
  );
}

export function PricingContextStrip(props: PricingContextStripProps) {
  const chips = buildFxChips(props.oracle, props.phpRate);
  const xlmText = props.oracle
    ? `≈ ${Number(props.oracle.xlmAmount).toFixed(3)} XLM`
    : props.loading
      ? "Quoting XLM..."
      : "XLM unavailable";

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-slate-900/[0.08] bg-white px-4 py-2.5 shadow-card">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
        <span className="font-medium text-slate-500">Endpoint Fee:</span>
        <span className="whitespace-nowrap font-mono font-semibold tabular-nums text-slate-950">
          $0.01 USDC
        </span>
        <span className="text-slate-300">·</span>
        <span className="whitespace-nowrap font-mono tabular-nums text-slate-600">{xlmText}</span>
        {props.error && <span className="text-amber-700">({props.error})</span>}
      </div>
      <FxChipStrip
        chips={chips}
        contractId={props.oracle?.quote.contractId}
        loading={props.loading}
        onRefresh={props.onRefresh}
      />
    </div>
  );
}
