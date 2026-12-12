"use client";

import { AlertTriangle, Coins, FileText, Loader2, Lock, Zap } from "lucide-react";
import { SAMPLE_RECEIPTS } from "./types";

interface ReceiptRequestFormProps {
  receiptText: string;
  onChangeReceipt: (next: string) => void;
  probing: boolean;
  paying: boolean;
  actionError: string | null;
  onProbe: () => void;
  onPayAndRun: () => void;
}

function EndpointTitleHeader() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <FileText className="h-4 w-4 text-emerald-400" />
        <h3 className="text-sm font-semibold text-zinc-100">
          Paid API Endpoint:{" "}
          <code className="font-mono text-emerald-300">POST /api/demo/receipt-ocr</code>
        </h3>
      </div>
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-xs font-medium text-emerald-300">
        <Coins className="h-3 w-3" />
        $0.01 USDC / call
      </span>
    </div>
  );
}

function SampleReceiptButtons({
  receiptText,
  onChangeReceipt,
}: {
  receiptText: string;
  onChangeReceipt: (next: string) => void;
}) {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-1.5">
      <span className="mr-1 text-xs text-zinc-400">Sample PH Receipt:</span>
      {SAMPLE_RECEIPTS.map((sample) => (
        <button
          key={sample.id}
          type="button"
          onClick={() => onChangeReceipt(sample.text)}
          className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
            receiptText === sample.text
              ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-200"
              : "border-zinc-800 bg-zinc-900/70 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
          }`}
        >
          {sample.label}
        </button>
      ))}
    </div>
  );
}

function RequestActionButtons({
  probing,
  paying,
  onProbe,
  onPayAndRun,
}: {
  probing: boolean;
  paying: boolean;
  onProbe: () => void;
  onPayAndRun: () => void;
}) {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={onProbe}
        disabled={probing || paying}
        className="inline-flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/20 disabled:opacity-50"
      >
        {probing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
        1. Probe Unpaid (Inspect HTTP 402)
      </button>
      <button
        type="button"
        onClick={onPayAndRun}
        disabled={paying || probing}
        className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-xs font-semibold text-zinc-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-50"
      >
        {paying ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Zap className="h-4 w-4 fill-zinc-950" />
        )}
        {paying ? "Signing Soroban Auth & Settling (~5s)..." : "2. Pay $0.01 & Run (Live Testnet)"}
      </button>
    </div>
  );
}

export function ReceiptRequestForm(props: ReceiptRequestFormProps) {
  return (
    <div className="rounded-xl border border-zinc-800/90 bg-[#111114] p-4">
      <EndpointTitleHeader />
      <SampleReceiptButtons
        receiptText={props.receiptText}
        onChangeReceipt={props.onChangeReceipt}
      />
      <textarea
        value={props.receiptText}
        onChange={(e) => props.onChangeReceipt(e.target.value)}
        rows={6}
        className="mt-3 w-full rounded-lg border border-zinc-800 bg-[#09090b] p-3 font-mono text-xs text-zinc-200 outline-none focus:border-emerald-500/50"
        placeholder="Paste raw Philippine POS receipt text..."
      />
      <RequestActionButtons
        probing={props.probing}
        paying={props.paying}
        onProbe={props.onProbe}
        onPayAndRun={props.onPayAndRun}
      />
      {props.actionError && (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-950/30 p-3 text-xs text-rose-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{props.actionError}</span>
        </div>
      )}
    </div>
  );
}
