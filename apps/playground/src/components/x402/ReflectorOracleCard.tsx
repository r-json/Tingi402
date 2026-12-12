"use client";

import { Activity, ExternalLink, Loader2, RefreshCw } from "lucide-react";
import type { ReflectorOraclePayload } from "./types";

interface ReflectorOracleCardProps {
  oracle: ReflectorOraclePayload | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
}

function OracleQuoteReadout({
  oracle,
  loading,
  error,
}: {
  oracle: ReflectorOraclePayload | null;
  loading: boolean;
  error: string | null;
}) {
  if (loading && !oracle) {
    return (
      <div className="mt-2 flex items-center gap-2 text-xs text-zinc-400">
        <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-400" />
        Simulating read-only <code className="font-mono">lastprice(&quot;XLM&quot;)</code> on
        Soroban RPC...
      </div>
    );
  }
  if (error) return <p className="mt-2 text-xs text-amber-400">{error}</p>;
  if (!oracle) return null;

  return (
    <div className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1">
      <div className="font-mono text-lg font-bold text-white">
        $0.01 USDC <span className="text-sm font-normal text-zinc-400">≈</span>{" "}
        <span className="text-sky-300">{oracle.xlmAmount} XLM</span>
      </div>
      <div className="font-mono text-xs text-zinc-400">
        1 XLM = <span className="text-zinc-200">${oracle.quote.priceUsd.toFixed(6)}</span> (scale
        10^{oracle.quote.decimals})
      </div>
    </div>
  );
}

function OracleControls({
  contractId,
  loading,
  onRefresh,
}: {
  contractId?: string;
  loading: boolean;
  onRefresh: () => void;
}) {
  return (
    <div className="flex items-center gap-2">
      {contractId && (
        <a
          href={`https://stellar.expert/explorer/testnet/contract/${contractId}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded-md border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 font-mono text-[11px] text-sky-300 hover:bg-sky-500/20"
        >
          {contractId.slice(0, 6)}...{contractId.slice(-4)}
          <ExternalLink className="h-3 w-3" />
        </a>
      )}
      <button
        type="button"
        onClick={onRefresh}
        disabled={loading}
        className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-900 px-2 py-1 text-xs text-zinc-300 hover:border-zinc-700 hover:text-white disabled:opacity-50"
      >
        <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
        Refresh
      </button>
    </div>
  );
}

function OracleFxReferenceStrip({ oracle }: { oracle: ReflectorOraclePayload }) {
  if (!oracle.fxReference || oracle.fxReference.length === 0) return null;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-zinc-800/70 pt-2.5 text-[11px]">
      <span className="text-zinc-500">Reflector FX Reference:</span>
      {oracle.fxReference.map((fx) => (
        <span
          key={fx.asset}
          className="rounded border border-zinc-800 bg-zinc-950/80 px-2 py-0.5 font-mono text-zinc-300"
        >
          1 USD ≈ {fx.unitsPerUsd ?? "—"} {fx.asset}
        </span>
      ))}
      <span className="ml-auto font-mono text-[10px] text-zinc-500">
        Updated {new Date(oracle.quote.updatedAtIso).toLocaleTimeString()}
      </span>
    </div>
  );
}

export function ReflectorOracleCard({
  oracle,
  loading,
  error,
  onRefresh,
}: ReflectorOracleCardProps) {
  return (
    <div className="rounded-xl border border-sky-500/25 bg-gradient-to-br from-sky-950/30 via-[#111114] to-[#111114] p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-sky-400" />
            <span className="text-xs font-semibold uppercase tracking-wider text-sky-300">
              Live Reflector Oracle (SEP-40 on Soroban Testnet)
            </span>
          </div>
          <OracleQuoteReadout oracle={oracle} loading={loading} error={error} />
        </div>
        <OracleControls
          contractId={oracle?.quote.contractId}
          loading={loading}
          onRefresh={onRefresh}
        />
      </div>
      {oracle && <OracleFxReferenceStrip oracle={oracle} />}
    </div>
  );
}
