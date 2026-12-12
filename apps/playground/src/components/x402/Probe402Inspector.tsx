"use client";

import { useState } from "react";
import type { DecodedPaymentRequired, Probe402State } from "./types";

function RequirementSummaryGrid({
  reqOption,
}: {
  reqOption: NonNullable<DecodedPaymentRequired["accepts"]>[number];
}) {
  const tiles = [
    { label: "Price", value: "$0.01 USDC", sub: `${reqOption.amount} units`, cls: "text-white" },
    {
      label: "Network",
      value: reqOption.network,
      sub: `scheme: ${reqOption.scheme}`,
      cls: "text-emerald-300",
    },
    {
      label: "USDC SAC",
      value: `${reqOption.asset.slice(0, 8)}...${reqOption.asset.slice(-4)}`,
      sub: "SEP-41 (7 dec)",
      cls: "text-zinc-200",
    },
    {
      label: "Gas Sponsorship",
      value: reqOption.extra?.areFeesSponsored ? "Sponsored (0 XLM)" : "Client Paid",
      sub: "OpenZeppelin Relayer",
      cls: "text-sky-300",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
      {tiles.map((tile) => (
        <div key={tile.label} className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-2.5">
          <div className="text-[10px] uppercase tracking-wider text-zinc-500">{tile.label}</div>
          <div className={`mt-0.5 truncate font-mono text-xs font-semibold ${tile.cls}`}>
            {tile.value}
          </div>
          <div className="font-mono text-[10px] text-zinc-400">{tile.sub}</div>
        </div>
      ))}
    </div>
  );
}

export function Probe402Inspector({ probeResult }: { probeResult: Probe402State }) {
  const [showRawHeader, setShowRawHeader] = useState(false);
  const reqOption = probeResult.decodedHeader?.accepts?.[0];
  const payloadText =
    showRawHeader && probeResult.rawHeader
      ? `PAYMENT-REQUIRED: ${probeResult.rawHeader}`
      : JSON.stringify(probeResult.decodedHeader ?? probeResult.body, null, 2);

  return (
    <div className="overflow-hidden rounded-xl border border-amber-500/30 bg-[#111114]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 bg-amber-500/10 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="rounded bg-amber-500/20 px-2 py-0.5 font-mono text-xs font-bold text-amber-300">
            HTTP {probeResult.status}
          </span>
          <span className="text-xs font-semibold text-amber-100">
            Payment Required — Decoded <code className="font-mono">PAYMENT-REQUIRED</code> Header
          </span>
        </div>
        {probeResult.rawHeader && (
          <button
            type="button"
            onClick={() => setShowRawHeader((v) => !v)}
            className="text-[11px] font-medium text-amber-300 underline-offset-2 hover:underline"
          >
            {showRawHeader ? "Show Decoded JSON" : "Show Raw Base64 Header"}
          </button>
        )}
      </div>

      <div className="space-y-3 p-4">
        {reqOption && <RequirementSummaryGrid reqOption={reqOption} />}
        <pre className="max-h-60 overflow-auto rounded-lg border border-zinc-800 bg-[#09090b] p-3 font-mono text-[11px] leading-relaxed text-zinc-300">
          {payloadText}
        </pre>
      </div>
    </div>
  );
}
