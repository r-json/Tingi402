"use client";

import { CheckCircle2, ExternalLink, RotateCcw, Unlock } from "lucide-react";
import type { PaidExecutionState } from "./types";

interface UnlockedReceiptViewProps {
  paidResult: PaidExecutionState;
  onScanAnother: () => void;
}

type ParsedReceipt = NonNullable<PaidExecutionState["apiResponse"]>["parsed"];

function ReceiptTotalsFooter({ parsed }: { parsed: ParsedReceipt }) {
  return (
    <tfoot className="border-t border-slate-200">
      <tr className="text-xs text-slate-500">
        <td colSpan={2} className="pt-2.5">
          VAT (12% included)
        </td>
        <td className="pt-2.5 text-right font-mono tabular-nums">₱{parsed.vat12Php.toFixed(2)}</td>
      </tr>
      <tr className="text-sm font-semibold text-slate-950">
        <td colSpan={2} className="pt-1.5">
          Total Parsed (PHP)
        </td>
        <td className="pt-1.5 text-right font-mono tabular-nums">₱{parsed.totalPhp.toFixed(2)}</td>
      </tr>
    </tfoot>
  );
}

function ReceiptItemsTable({ parsed }: { parsed: ParsedReceipt }) {
  return (
    <table className="w-full text-left text-xs">
      <thead>
        <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
          <th className="pb-2 font-medium">Item</th>
          <th className="pb-2 text-right font-medium">Qty</th>
          <th className="pb-2 text-right font-medium">Amount</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {parsed.items.map((item, idx) => (
          <tr key={`${item.name}-${idx}`}>
            <td className="py-2 font-medium text-slate-800">{item.name}</td>
            <td className="py-2 text-right font-mono tabular-nums text-slate-500">{item.qty}</td>
            <td className="py-2 text-right font-mono tabular-nums text-slate-900">
              ₱{item.lineTotalPhp.toFixed(2)}
            </td>
          </tr>
        ))}
      </tbody>
      <ReceiptTotalsFooter parsed={parsed} />
    </table>
  );
}

function UnlockedHeaderBar({
  paidResult,
  parsed,
}: {
  paidResult: PaidExecutionState;
  parsed: ParsedReceipt;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-2.5 border-b border-emerald-200/80 bg-[#ECFDF5] px-4 py-3.5">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#059669]">
            <Unlock className="h-3 w-3" />
            Receipt Unlocked
          </span>
          <span className="font-mono text-[11px] tabular-nums text-emerald-800">
            Paid $0.01 in {(paidResult.elapsedMs / 1000).toFixed(2)}s
          </span>
        </div>
        <h3 className="mt-2 truncate text-sm font-semibold text-slate-950">{parsed.merchant}</h3>
        <p className="mt-0.5 truncate text-xs text-slate-600">
          {parsed.branch} · {parsed.orNumber}
        </p>
      </div>
      {paidResult.settlement.explorerUrl && (
        <a
          href={paidResult.settlement.explorerUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#059669] px-3 py-1.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-emerald-700"
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>Paid &amp; Verified on Stellar</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      )}
    </div>
  );
}

export function UnlockedReceiptView({ paidResult, onScanAnother }: UnlockedReceiptViewProps) {
  const parsed = paidResult.apiResponse?.parsed;
  if (!parsed) return null;

  return (
    <div className="animate-unlock-reveal overflow-hidden rounded-xl border border-emerald-200 bg-white shadow-2xs">
      <UnlockedHeaderBar paidResult={paidResult} parsed={parsed} />
      <div className="p-4">
        <ReceiptItemsTable parsed={parsed} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-[#F8FAFC] px-4 py-2.5 text-xs">
        <span className="text-slate-600">
          Customer paid <strong className="font-semibold text-slate-900">$0.01 USDC</strong> · $0.00
          network fee
        </span>
        <button
          type="button"
          onClick={onScanAnother}
          className="inline-flex items-center gap-1 font-semibold text-[#2563EB] hover:text-[#1D4ED8] hover:underline"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Try Another Receipt</span>
        </button>
      </div>
    </div>
  );
}
