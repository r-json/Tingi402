"use client";

import { ArrowRight, CheckCircle2, ExternalLink, Terminal } from "lucide-react";
import type { PaidExecutionState } from "./types";

interface ReceiptSummaryCardProps {
  paidResult: PaidExecutionState;
  onOpenRawProof: () => void;
}

type ParsedReceipt = NonNullable<PaidExecutionState["apiResponse"]>["parsed"];

function StellarExpertLink({ url }: { url: string | null }) {
  if (!url) return null;
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
    >
      Verify Settlement on Stellar Expert
      <ExternalLink className="h-4 w-4" />
    </a>
  );
}

function ReceiptHeaderBar({
  paidResult,
  parsed,
}: {
  paidResult: PaidExecutionState;
  parsed: ParsedReceipt;
}) {
  const settledDate = new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 bg-emerald-50/60 px-5 py-4">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-700">
            SETTLED · HTTP {paidResult.settlement.status}
          </span>
          <span className="font-mono text-xs tabular-nums text-slate-500">
            {(paidResult.elapsedMs / 1000).toFixed(2)}s finality
          </span>
        </div>
        <h3 className="mt-2 text-sm font-semibold text-slate-900">{parsed.merchant}</h3>
        <p className="mt-0.5 text-xs text-slate-600">
          {parsed.branch} · {settledDate} · {parsed.orNumber} · TIN {parsed.birTin}
        </p>
      </div>
      <StellarExpertLink url={paidResult.settlement.explorerUrl} />
    </div>
  );
}

function ReceiptTotalsFooter({ parsed }: { parsed: ParsedReceipt }) {
  return (
    <tfoot className="border-t border-slate-200 text-xs">
      <tr>
        <td colSpan={2} className="pt-3 text-slate-500">
          Vatable Sales (12% VAT: ₱{parsed.vat12Php.toFixed(2)})
        </td>
        <td className="pt-3 text-right font-mono tabular-nums text-slate-600">
          ₱{parsed.vatableSalesPhp.toFixed(2)}
        </td>
      </tr>
      <tr>
        <td colSpan={2} className="pt-2 text-sm font-semibold text-slate-900">
          Total Extracted (PHP)
        </td>
        <td className="pt-2 text-right font-mono text-sm font-semibold tabular-nums text-slate-900">
          ₱{parsed.totalPhp.toFixed(2)}
        </td>
      </tr>
    </tfoot>
  );
}

function ReceiptLineItemsTable({ parsed }: { parsed: ParsedReceipt }) {
  return (
    <div className="overflow-x-auto px-5 py-4">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <th className="pb-2 font-medium">Line Item</th>
            <th className="pb-2 text-right font-medium">Qty</th>
            <th className="pb-2 text-right font-medium">Amount (PHP)</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {parsed.items.map((item, idx) => (
            <tr key={`${item.name}-${idx}`}>
              <td className="py-2.5 font-medium text-slate-800">{item.name}</td>
              <td className="py-2.5 text-right font-mono tabular-nums text-slate-600">
                {item.qty}
              </td>
              <td className="py-2.5 text-right font-mono tabular-nums text-slate-900">
                ₱{item.lineTotalPhp.toFixed(2)}
              </td>
            </tr>
          ))}
        </tbody>
        <ReceiptTotalsFooter parsed={parsed} />
      </table>
    </div>
  );
}

function ReceiptSettlementFooter({
  paidResult,
  onOpenRawProof,
}: {
  paidResult: PaidExecutionState;
  onOpenRawProof: () => void;
}) {
  const beforeUsdc = Number(paidResult.balances.buyerBefore?.usdcBalance ?? 0).toFixed(2);
  const afterUsdc = Number(paidResult.balances.buyerAfter?.usdcBalance ?? 0).toFixed(2);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/70 px-5 py-3 text-xs">
      <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span>Buyer: {beforeUsdc}</span>
          <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
          <span className="font-semibold text-slate-900">{afterUsdc} USDC</span>
        </span>
        <span className="text-slate-300">·</span>
        <span className="text-sky-700">Gas Spent: 0.0000000 XLM</span>
      </div>
      <button
        type="button"
        onClick={onOpenRawProof}
        className="inline-flex items-center gap-1.5 font-medium text-blue-700 hover:underline"
      >
        <Terminal className="h-4 w-4" />
        Inspect Raw Proof
      </button>
    </div>
  );
}

export function ReceiptSummaryCard({ paidResult, onOpenRawProof }: ReceiptSummaryCardProps) {
  const parsed = paidResult.apiResponse?.parsed;
  if (!parsed) return null;

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <ReceiptHeaderBar paidResult={paidResult} parsed={parsed} />
      <ReceiptLineItemsTable parsed={parsed} />
      <ReceiptSettlementFooter paidResult={paidResult} onOpenRawProof={onOpenRawProof} />
    </section>
  );
}
