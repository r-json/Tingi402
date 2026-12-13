"use client";

import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Loader2,
  Lock,
  Receipt,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import type { GaianRateUi } from "../gaian/types";
import { SAMPLE_RECEIPTS, type PaidExecutionState, type X402Stage } from "./types";
import { UnlockedReceiptView } from "./UnlockedReceiptView";

interface CustomerReceiptClientCardProps {
  receiptText: string;
  onChangeReceipt: (next: string) => void;
  stage: X402Stage;
  busy: boolean;
  paidResult: PaidExecutionState | null;
  phpRate: GaianRateUi | null;
  actionError: string | null;
  onPayAndUnlock: () => void;
  onTestLockedState: () => void;
  onReset: () => void;
}

const CUSTOMER_BEATS = [
  { id: 1, title: "Customer tries your API", outcome: "Locked ($0.01 required)" },
  { id: 2, title: "Customer clicks Pay $0.01", outcome: "Paid instantly (no card or gas fee)" },
  { id: 3, title: "Your API unlocks the answer", outcome: "You just earned +$0.01" },
] as const;

function resolveBeatState(id: number, stage: X402Stage): "idle" | "active" | "done" {
  if (stage === "settled") return "done";
  if (stage === "probing") return id === 1 ? "active" : "idle";
  if (stage === "probed") return id === 1 ? "done" : "idle";
  if (stage === "signing" || stage === "settling") {
    if (id === 1) return "done";
    return id === 2 ? "active" : "idle";
  }
  return "idle";
}

function BeatBadge({ id, state }: { id: number; state: "idle" | "active" | "done" }) {
  if (state === "done") return <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" />;
  if (state === "active")
    return <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#2563EB]" />;
  return (
    <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-slate-300 font-mono text-[10px] font-semibold text-slate-500">
      {id}
    </span>
  );
}

function ThreeBeatStrip({ stage }: { stage: X402Stage }) {
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
      {CUSTOMER_BEATS.map((beat) => {
        const state = resolveBeatState(beat.id, stage);
        const cls =
          state === "done"
            ? "border-emerald-200 bg-[#ECFDF5]/80"
            : state === "active"
              ? "border-blue-200 bg-[#EFF6FF]"
              : "border-slate-200/80 bg-[#F8FAFC]";
        return (
          <div key={beat.id} className={`rounded-lg border p-2.5 transition ${cls}`}>
            <div className="flex items-center gap-1.5">
              <BeatBadge id={beat.id} state={state} />
              <span className="text-[11px] font-semibold text-slate-900">{beat.title}</span>
            </div>
            <div className="mt-1 pl-5 text-[11px] text-slate-600">{beat.outcome}</div>
          </div>
        );
      })}
    </div>
  );
}

function SampleReceiptPills(props: {
  receiptText: string;
  onChangeReceipt: (next: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-xs font-medium text-slate-500">Pick a receipt:</span>
      {SAMPLE_RECEIPTS.map((sample) => (
        <button
          key={sample.id}
          type="button"
          onClick={() => props.onChangeReceipt(sample.text)}
          className={`whitespace-nowrap rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
            props.receiptText === sample.text
              ? "border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8]"
              : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-950"
          }`}
        >
          {sample.label}
        </button>
      ))}
    </div>
  );
}

function ReceiptPickerRow(props: { receiptText: string; onChangeReceipt: (next: string) => void }) {
  const [editing, setEditing] = useState(false);

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SampleReceiptPills
          receiptText={props.receiptText}
          onChangeReceipt={props.onChangeReceipt}
        />
        <button
          type="button"
          onClick={() => setEditing((v) => !v)}
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
        >
          {editing ? (
            <ChevronDown className="h-3.5 w-3.5" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5" />
          )}
          <span>Edit text</span>
        </button>
      </div>
      {editing && (
        <textarea
          rows={4}
          value={props.receiptText}
          onChange={(e) => props.onChangeReceipt(e.target.value)}
          className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] p-2.5 font-mono text-xs text-slate-800 outline-none focus:border-blue-400 focus:bg-white"
        />
      )}
    </div>
  );
}

function resolveBusyLabel(stage: X402Stage): string {
  if (stage === "probing") return "Checking $0.01 paywall...";
  if (stage === "signing") return "Paying $0.01 (no gas fee)...";
  if (stage === "settling") return "Unlocking receipt...";
  return "Pay $0.01 & Unlock Receipt";
}

function BlurredReceiptBackdrop({ receiptText }: { receiptText: string }) {
  const previewLines = receiptText.split("\n").slice(0, 6);
  return (
    <div
      className="pointer-events-none absolute inset-0 select-none space-y-2 p-5 opacity-40 blur-[5px]"
      aria-hidden
    >
      <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
        <span>EXTRACTED RECEIPT ITEMS</span>
        <span>AMOUNT (PHP)</span>
      </div>
      {previewLines.map((line, i) => (
        <div key={i} className="rounded bg-white px-3 py-1.5 font-mono text-xs text-slate-600">
          {line}
        </div>
      ))}
    </div>
  );
}

function LockedOverlayActions(props: {
  stage: X402Stage;
  busy: boolean;
  onPayAndUnlock: () => void;
  onTestLockedState: () => void;
}) {
  return (
    <>
      <button
        type="button"
        onClick={props.onPayAndUnlock}
        disabled={props.busy}
        className="mt-4 inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_1px_2px_rgba(37,99,235,0.28),0_10px_24px_-8px_rgba(37,99,235,0.55)] transition hover:bg-[#1D4ED8] disabled:opacity-60"
      >
        {props.busy ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Sparkles className="h-4 w-4" />
        )}
        <span>{resolveBusyLabel(props.stage)}</span>
      </button>
      <button
        type="button"
        onClick={props.onTestLockedState}
        disabled={props.busy}
        className="mt-2.5 text-xs font-medium text-slate-500 underline decoration-slate-300 underline-offset-2 transition hover:text-slate-900 disabled:opacity-50"
      >
        Or try calling without paying first (see HTTP 402 lock)
      </button>
    </>
  );
}

function LockedPreviewSurface(props: {
  receiptText: string;
  stage: X402Stage;
  busy: boolean;
  phpEstimate: string;
  onPayAndUnlock: () => void;
  onTestLockedState: () => void;
}) {
  const heading =
    props.stage === "probed"
      ? "Paywall Triggered — $0.01 Required to Unlock"
      : `API Locked — Costs $0.01 (≈ ₱${props.phpEstimate}) to scan this receipt.`;

  return (
    <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-[#F8FAFC]">
      <BlurredReceiptBackdrop receiptText={props.receiptText} />
      <div className="relative z-10 flex min-h-[268px] flex-col items-center justify-center bg-white/80 px-5 py-7 text-center backdrop-blur-[2px]">
        <span className="flex h-11 w-11 items-center justify-center rounded-full border border-blue-200 bg-[#EFF6FF] text-[#2563EB] shadow-2xs">
          <Lock className="h-5 w-5" />
        </span>
        <div className="mt-3 text-sm font-semibold text-slate-950">{heading}</div>
        <p className="mt-1 max-w-sm text-xs text-slate-600">
          Pay $0.01 instantly from the sandbox customer wallet—no credit card or network fees.
        </p>
        <LockedOverlayActions
          stage={props.stage}
          busy={props.busy}
          onPayAndUnlock={props.onPayAndUnlock}
          onTestLockedState={props.onTestLockedState}
        />
      </div>
    </div>
  );
}

function ClientCardHeader() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
      <div className="flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
          <Receipt className="h-4 w-4" />
        </span>
        <div>
          <h2 className="text-sm font-semibold text-slate-950">What the Customer Sees</h2>
          <p className="text-[11px] text-slate-500">Mock ReceiptAI App calling your API</p>
        </div>
      </div>
      <span className="rounded-md border border-slate-200 bg-[#F8FAFC] px-2 py-0.5 font-mono text-[11px] text-slate-600">
        /api/demo/receipt-ocr
      </span>
    </div>
  );
}

export function CustomerReceiptClientCard(props: CustomerReceiptClientCardProps) {
  const rateNum = props.phpRate ? Number(props.phpRate.exchangeRate) : NaN;
  const phpEstimate = Number.isFinite(rateNum) ? (0.01 * rateNum).toFixed(2) : "0.64";

  return (
    <section className="flex flex-col space-y-4 rounded-2xl border border-slate-900/[0.08] bg-white p-5 shadow-card sm:p-6">
      <ClientCardHeader />
      <ReceiptPickerRow receiptText={props.receiptText} onChangeReceipt={props.onChangeReceipt} />
      <ThreeBeatStrip stage={props.stage} />
      {props.paidResult ? (
        <UnlockedReceiptView paidResult={props.paidResult} onScanAnother={props.onReset} />
      ) : (
        <LockedPreviewSurface
          receiptText={props.receiptText}
          stage={props.stage}
          busy={props.busy}
          phpEstimate={phpEstimate}
          onPayAndUnlock={props.onPayAndUnlock}
          onTestLockedState={props.onTestLockedState}
        />
      )}
      {props.actionError && (
        <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-[#FFF1F2] px-3.5 py-2.5 text-xs text-rose-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#E11D48]" />
          <span>{props.actionError}</span>
        </div>
      )}
    </section>
  );
}
