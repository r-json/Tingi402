"use client";

import { ArrowRight, CheckCircle2, ExternalLink, Sparkles } from "lucide-react";
import type { PaidExecutionState } from "./types";

function TraceStatCard({
  label,
  title,
  primary,
  secondary,
  primaryClass = "text-zinc-200",
  secondaryClass = "text-zinc-500",
}: {
  label: string;
  title?: string;
  primary: React.ReactNode;
  secondary: string;
  primaryClass?: string;
  secondaryClass?: string;
}) {
  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
        {label}
      </div>
      <div className={`mt-1 truncate font-mono text-xs ${primaryClass}`} title={title}>
        {primary}
      </div>
      <div className={`mt-0.5 truncate font-mono text-[10px] ${secondaryClass}`}>{secondary}</div>
    </div>
  );
}

function WireTraceCards({ paidResult }: { paidResult: PaidExecutionState }) {
  const beforeUsdc = Number(paidResult.balances.buyerBefore?.usdcBalance ?? 0).toFixed(2);
  const afterUsdc = Number(paidResult.balances.buyerAfter?.usdcBalance ?? 0).toFixed(2);
  const sigPrimary = paidResult.signatureTrace
    ? `${paidResult.signatureTrace.headerLength}B PAYMENT-SIGNATURE`
    : "Signed";

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
      <TraceStatCard
        label="1. Soroban SignAuthEntry"
        primary={sigPrimary}
        secondary={paidResult.signatureTrace?.txPreview ?? "ExactStellarScheme"}
      />
      <TraceStatCard
        label="2. Buyer USDC / XLM Delta"
        primary={
          <span className="inline-flex items-center gap-1.5">
            <span>{beforeUsdc}</span>
            <ArrowRight className="h-3 w-3 text-zinc-500" />
            <span className="text-emerald-300">{afterUsdc} USDC</span>
          </span>
        }
        secondary="XLM gas spent: 0.0000000 XLM"
        secondaryClass="text-sky-300"
      />
      <TraceStatCard
        label="3. Stellar Tx Hash"
        title={paidResult.settlement.txHash ?? ""}
        primary={paidResult.settlement.txHash ?? "—"}
        primaryClass="text-emerald-300"
        secondary="Finality via OpenZeppelin Relayer"
      />
    </div>
  );
}

type ParsedReceipt = NonNullable<PaidExecutionState["apiResponse"]>["parsed"];

function ParsedReceiptCard({ parsed }: { parsed: ParsedReceipt }) {
  return (
    <div className="rounded-lg border border-zinc-800 bg-[#09090b] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-2.5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-emerald-400" />
          <span className="text-xs font-semibold text-zinc-100">
            Unlocked API Response — {parsed.merchant}
          </span>
        </div>
        <span className="font-mono text-[11px] text-zinc-400">
          TIN {parsed.birTin} · {parsed.orNumber}
        </span>
      </div>
      <div className="mt-3 space-y-1.5 font-mono text-xs">
        {parsed.items.map((item, idx) => (
          <div
            key={`${item.name}-${idx}`}
            className="flex items-center justify-between text-zinc-300"
          >
            <span>
              {item.qty}x {item.name}
            </span>
            <span>PHP {item.lineTotalPhp.toFixed(2)}</span>
          </div>
        ))}
        <div className="mt-2 flex justify-between border-t border-zinc-800 pt-2 text-[11px] text-zinc-400">
          <span>Vatable Sales (12% VAT: PHP {parsed.vat12Php.toFixed(2)})</span>
          <span>PHP {parsed.vatableSalesPhp.toFixed(2)}</span>
        </div>
        <div className="flex justify-between pt-1 text-sm font-bold text-emerald-300">
          <span>Total Extracted</span>
          <span>PHP {parsed.totalPhp.toFixed(2)}</span>
        </div>
      </div>
    </div>
  );
}

function SettlementBanner({ paidResult }: { paidResult: PaidExecutionState }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 bg-emerald-500/10 px-4 py-3">
      <div className="flex items-center gap-2">
        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
        <span className="rounded bg-emerald-500/20 px-2 py-0.5 font-mono text-xs font-bold text-emerald-300">
          HTTP {paidResult.settlement.status} OK
        </span>
        <span className="text-xs font-semibold text-emerald-100">
          Settled on Stellar Testnet ({(paidResult.elapsedMs / 1000).toFixed(2)}s)
        </span>
      </div>
      {paidResult.settlement.explorerUrl && (
        <a
          href={paidResult.settlement.explorerUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400"
        >
          Verify on Stellar Expert
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      )}
    </div>
  );
}

export function SettlementResultCard({ paidResult }: { paidResult: PaidExecutionState }) {
  return (
    <div className="overflow-hidden rounded-xl border border-emerald-500/40 bg-[#111114]">
      <SettlementBanner paidResult={paidResult} />
      <div className="space-y-4 p-4">
        <WireTraceCards paidResult={paidResult} />
        {paidResult.apiResponse?.parsed && (
          <ParsedReceiptCard parsed={paidResult.apiResponse.parsed} />
        )}
        <div>
          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Decoded <code className="font-mono text-zinc-200">PAYMENT-RESPONSE</code> Header
          </div>
          <pre className="max-h-48 overflow-auto rounded-lg border border-zinc-800 bg-[#09090b] p-3 font-mono text-[11px] text-zinc-300">
            {JSON.stringify(paidResult.settlement.decodedPaymentResponse, null, 2)}
          </pre>
        </div>
      </div>
    </div>
  );
}
