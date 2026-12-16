"use client";

import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2, ExternalLink, RotateCcw, Unlock } from "lucide-react";
import type { PaidExecutionState } from "./types";

interface UnlockedReceiptViewProps {
  paidResult: PaidExecutionState;
  onScanAnother: () => void;
  onNextStep: () => void;
}

type ParsedReceipt = NonNullable<PaidExecutionState["apiResponse"]>["parsed"];

function formatLocalMoney(amount: number, currency: string, symbol: string): string {
  const decimals = currency === "CLP" ? 0 : 2;
  const formatted = amount.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${symbol}${formatted}`;
}

function ReceiptTotalsFooter({ parsed }: { parsed: ParsedReceipt }) {
  const currency = parsed.currency || "PHP";
  const symbol = parsed.currencySymbol ?? "₱";
  const taxAmount = parsed.taxAmountLocal ?? parsed.vat12Php;
  const totalAmount = parsed.totalLocal ?? parsed.totalPhp;

  return (
    <tfoot className="border-t border-neutral-200">
      <tr className="text-xs text-[#52525B]">
        <td colSpan={2} className="pt-2.5">
          {parsed.taxLabel ?? "VAT (12% included)"}
        </td>
        <td className="whitespace-nowrap pt-2.5 text-right font-mono tabular-nums">
          {formatLocalMoney(taxAmount, currency, symbol)}
        </td>
      </tr>
      <tr className="text-sm font-semibold text-[#0A0A0A]">
        <td colSpan={2} className="pt-1.5">
          Total Parsed ({currency})
        </td>
        <td className="whitespace-nowrap pt-1.5 text-right font-mono tabular-nums">
          {formatLocalMoney(totalAmount, currency, symbol)}
        </td>
      </tr>
    </tfoot>
  );
}

function ReceiptItemsTable({ parsed }: { parsed: ParsedReceipt }) {
  const currency = parsed.currency || "PHP";
  const symbol = parsed.currencySymbol ?? "₱";

  return (
    <table className="w-full text-left text-xs">
      <thead>
        <tr className="border-b border-neutral-200 text-[11px] font-semibold uppercase tracking-wide text-neutral-400">
          <th className="pb-2 font-medium">Item</th>
          <th className="pb-2 text-right font-medium">Qty</th>
          <th className="pb-2 text-right font-medium">Amount ({currency})</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-neutral-100">
        {parsed.items.map((item, idx) => (
          <tr key={`${item.name}-${idx}`}>
            <td className="py-2 font-medium text-[#0A0A0A]">{item.name}</td>
            <td className="py-2 text-right font-mono tabular-nums text-[#52525B]">{item.qty}</td>
            <td className="whitespace-nowrap py-2 text-right font-mono tabular-nums text-[#0A0A0A]">
              {formatLocalMoney(item.lineTotal ?? item.lineTotalPhp, currency, symbol)}
            </td>
          </tr>
        ))}
      </tbody>
      <ReceiptTotalsFooter parsed={parsed} />
    </table>
  );
}

function UnlockedStatusPills({ elapsedMs, city }: { elapsedMs: number; city?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-emerald-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
        <Unlock className="h-3 w-3" />
        Receipt Unlocked · +$0.01 Earned
      </span>
      {city && (
        <span className="whitespace-nowrap rounded-full border border-neutral-200 bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-[#0A0A0A]">
          {city}
        </span>
      )}
      <span className="whitespace-nowrap font-mono text-[11px] tabular-nums text-emerald-800">
        {(elapsedMs / 1000).toFixed(2)}s · $0 gas
      </span>
    </div>
  );
}

function UnlockedHeaderBar({
  paidResult,
  parsed,
}: {
  paidResult: PaidExecutionState;
  parsed: ParsedReceipt;
}) {
  const taxIdLabel = parsed.taxIdLabel ?? "BIR TIN";
  const taxId = parsed.taxId ?? parsed.birTin;
  const docNum = parsed.receiptDocNumber ?? parsed.orNumber;

  return (
    <div className="flex flex-wrap items-start justify-between gap-2.5 border-b border-emerald-200/80 bg-emerald-50/75 px-4 py-3.5">
      <div className="min-w-0">
        <UnlockedStatusPills elapsedMs={paidResult.elapsedMs} city={parsed.city} />
        <h3 className="mt-2 truncate text-sm font-semibold text-[#0A0A0A]">{parsed.merchant}</h3>
        <p className="mt-0.5 truncate text-xs text-[#52525B]">
          {parsed.branch} · {taxIdLabel}: {taxId} · {docNum}
        </p>
      </div>
      {paidResult.settlement.explorerUrl && (
        <a
          href={paidResult.settlement.explorerUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>Verify on Stellar Expert</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      )}
    </div>
  );
}

export function UnlockedReceiptView({
  paidResult,
  onScanAnother,
  onNextStep,
}: UnlockedReceiptViewProps) {
  const parsed = paidResult.apiResponse?.parsed;
  if (!parsed) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="overflow-hidden rounded-xl border border-emerald-200 bg-white"
    >
      <UnlockedHeaderBar paidResult={paidResult} parsed={parsed} />
      <div className="p-4">
        <ReceiptItemsTable parsed={parsed} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-neutral-100 bg-[#FAFAFA] px-4 py-3 text-xs">
        <button
          type="button"
          onClick={onScanAnother}
          className="inline-flex items-center gap-1.5 font-medium text-[#52525B] transition hover:text-[#0A0A0A]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Try Another Receipt</span>
        </button>
        <button
          type="button"
          onClick={onNextStep}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#0A0A0A] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-neutral-800"
        >
          <span>Continue to Step 2</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </motion.div>
  );
}
