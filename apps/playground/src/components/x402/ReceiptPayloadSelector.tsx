"use client";

import { ChevronDown, ChevronRight } from "lucide-react";
import { useState } from "react";
import { SAMPLE_RECEIPTS } from "./types";

function SampleReceiptPills({
  receiptText,
  onChangeReceipt,
}: {
  receiptText: string;
  onChangeReceipt: (next: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1 text-xs font-medium text-slate-500">Sample Receipt:</span>
      {SAMPLE_RECEIPTS.map((sample) => (
        <button
          key={sample.id}
          type="button"
          onClick={() => onChangeReceipt(sample.text)}
          className={`whitespace-nowrap rounded-md border px-2.5 py-1 text-xs font-medium transition ${
            receiptText === sample.text
              ? "border-slate-950 bg-slate-950 text-white"
              : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-950"
          }`}
        >
          {sample.label}
        </button>
      ))}
    </div>
  );
}

export function ReceiptPayloadSelector({
  receiptText,
  onChangeReceipt,
}: {
  receiptText: string;
  onChangeReceipt: (next: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SampleReceiptPills receiptText={receiptText} onChangeReceipt={onChangeReceipt} />
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800"
        >
          {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          Edit payload
        </button>
      </div>
      {expanded && (
        <textarea
          value={receiptText}
          onChange={(e) => onChangeReceipt(e.target.value)}
          rows={5}
          className="mt-2.5 w-full rounded-lg border border-slate-200 bg-white p-2.5 font-mono text-xs text-slate-800 outline-none focus:border-slate-400"
          placeholder="Paste raw Philippine POS receipt text..."
        />
      )}
    </div>
  );
}
