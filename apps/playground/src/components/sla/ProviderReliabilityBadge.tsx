"use client";

import { ExternalLink, RefreshCw, ShieldCheck } from "lucide-react";
import type { ProviderReliabilityUiStats } from "./types";

interface ProviderReliabilityBadgeProps {
  stats: ProviderReliabilityUiStats | null;
  loading: boolean;
  onRefresh: () => void;
}

function buildMetricsLine(stats: ProviderReliabilityUiStats | null): string {
  if (!stats) return "Loading verified Soroban SLA history...";
  if (!stats.configured) return "Set NEXT_PUBLIC_SLA_REGISTRY_CONTRACT_ID to verify on Soroban";
  if (stats.totalJobs === 0) return "Contract ready · 0 recorded jobs yet";
  return `${stats.releasedCount} Released · ${stats.refundedCount} Refunded · $${stats.totalVolumeUsdc} USDC verified`;
}

function VerifiedOnSorobanPill({ href }: { href: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-emerald-200 bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 transition hover:bg-emerald-100/60"
    >
      <span>Verified on Soroban</span>
      <ExternalLink className="h-2.5 w-2.5" />
    </a>
  );
}

function RefreshReliabilityButton({
  loading,
  onRefresh,
}: {
  loading: boolean;
  onRefresh: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onRefresh}
      disabled={loading}
      title="Refresh Soroban provider reliability"
      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-200 bg-white px-2.5 py-1 text-[11px] font-medium text-emerald-800 transition hover:bg-emerald-100/50 disabled:opacity-50"
    >
      <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
      <span>Refresh</span>
    </button>
  );
}

export function ProviderReliabilityBadge({
  stats,
  loading,
  onRefresh,
}: ProviderReliabilityBadgeProps) {
  const pct = stats?.configured ? stats.reliabilityPercent : "--";
  const explorerUrl = stats?.contractExplorerUrl ?? null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/60 px-4 py-3 shadow-2xs">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-white text-emerald-700">
          <ShieldCheck className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#0A0A0A]">
              On-Chain Provider Reliability:{" "}
              <span className="font-mono text-emerald-700 tabular-nums">{pct}</span>
            </span>
            {explorerUrl && <VerifiedOnSorobanPill href={explorerUrl} />}
          </div>
          <p className="mt-0.5 truncate font-mono text-[11px] text-[#52525B]">
            {buildMetricsLine(stats)}
          </p>
        </div>
      </div>
      <RefreshReliabilityButton loading={loading} onRefresh={onRefresh} />
    </div>
  );
}
