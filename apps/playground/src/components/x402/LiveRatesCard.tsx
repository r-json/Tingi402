"use client";

import { ExternalLink, RefreshCw } from "lucide-react";
import type { GaianRateUi } from "../gaian/types";
import type { ReflectorOraclePayload } from "./types";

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

function OracleRateActions(props: {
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
          className="rounded-md p-1 text-neutral-400 transition hover:bg-neutral-100 hover:text-[#0A0A0A]"
        >
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      )}
      <button
        type="button"
        onClick={props.onRefresh}
        disabled={props.loading}
        title="Refresh live rates"
        className="rounded-md p-1 text-neutral-400 transition hover:bg-neutral-100 hover:text-[#0A0A0A] disabled:opacity-50"
      >
        <RefreshCw className={`h-3.5 w-3.5 ${props.loading ? "animate-spin" : ""}`} />
      </button>
    </div>
  );
}

export function LiveRatesCard(props: {
  oracle: ReflectorOraclePayload | null;
  phpRate: GaianRateUi | null;
  oracleLoading: boolean;
  oracleError: string | null;
  onRefreshOracle: () => void;
}) {
  const chips = buildFxChips(props.oracle, props.phpRate);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-neutral-200/80 bg-white px-4 py-3 shadow-2xs">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs font-medium text-[#52525B]">Live $0.01 local value:</span>
        {chips.map((chip) => (
          <span
            key={chip.code}
            className="whitespace-nowrap rounded-md border border-neutral-200 bg-[#FAFAFA] px-2 py-0.5 font-mono text-[11px] tabular-nums text-[#0A0A0A]"
          >
            <strong className="font-semibold">{chip.code}</strong> {chip.value}
          </span>
        ))}
        {props.oracleError && (
          <span className="text-[11px] text-amber-700">({props.oracleError})</span>
        )}
      </div>
      <OracleRateActions
        contractId={props.oracle?.quote.contractId}
        loading={props.oracleLoading}
        onRefresh={props.onRefreshOracle}
      />
    </div>
  );
}
