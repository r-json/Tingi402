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
  onNextStep: () => void;
}

const CALLER_BEATS = [
  { id: 1, title: "Caller requests your API", outcome: "Locked ($0.01 required)" },
  { id: 2, title: "Caller clicks Pay $0.01", outcome: "Paid in ~5s (no card or gas fee)" },
  { id: 3, title: "Your API unlocks receipt", outcome: "You just earned +$0.01" },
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
  if (state === "done") return <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />;
  if (state === "active") {
    return <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#FA5D19]" />;
  }
  return (
    <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-neutral-300 font-mono text-[10px] font-semibold text-neutral-500">
      {id}
    </span>
  );
}

function ThreeBeatStrip({ stage }: { stage: X402Stage }) {
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
      {CALLER_BEATS.map((beat) => {
        const state = resolveBeatState(beat.id, stage);
        const cls =
          state === "done"
            ? "border-emerald-200 bg-emerald-50/70"
            : state === "active"
              ? "border-[#FA5D19]/35 bg-[#FFF3ED]"
              : "border-neutral-200/80 bg-[#FAFAFA]";
        return (
          <div key={beat.id} className={`rounded-xl border p-2.5 transition ${cls}`}>
            <div className="flex items-center gap-1.5">
              <BeatBadge id={beat.id} state={state} />
              <span className="text-[11px] font-semibold text-[#0A0A0A]">{beat.title}</span>
            </div>
            <div className="mt-1 pl-5 text-[11px] text-[#52525B]">{beat.outcome}</div>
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
      <span className="text-xs font-medium text-[#52525B]">Sample receipt:</span>
      {SAMPLE_RECEIPTS.map((sample) => (
        <button
          key={sample.id}
          type="button"
          onClick={() => props.onChangeReceipt(sample.text)}
          className={`whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold transition ${
            props.receiptText === sample.text
              ? "border-[#FA5D19] bg-[#FFF3ED] text-[#C2410C]"
              : "border-neutral-200 bg-white text-[#52525B] hover:border-neutral-300 hover:text-[#0A0A0A]"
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
          className="inline-flex items-center gap-1 text-xs font-medium text-[#52525B] hover:text-[#0A0A0A]"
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
          className="w-full rounded-xl border border-neutral-200 bg-[#FAFAFA] p-2.5 font-mono text-xs text-[#0A0A0A] outline-none focus:border-[#FA5D19] focus:bg-white"
        />
      )}
    </div>
  );
}

function resolveBusyLabel(stage: X402Stage): string {
  if (stage === "probing") return "Checking $0.01 lock...";
  if (stage === "signing") return "Paying $0.01 (no gas fee)...";
  if (stage === "settling") return "Unlocking receipt data...";
  return "Pay $0.01 & Unlock Receipt";
}

function BlurredReceiptBackdrop({ receiptText }: { receiptText: string }) {
  const previewLines = receiptText.split("\n").slice(0, 6);
  return (
    <div
      className="pointer-events-none absolute inset-0 select-none space-y-2 p-5 opacity-40 blur-[5px]"
      aria-hidden
    >
      <div className="flex items-center justify-between text-xs font-semibold text-neutral-700">
        <span>EXTRACTED RECEIPT ITEMS</span>
        <span>LOCAL AMOUNT</span>
      </div>
      {previewLines.map((line, i) => (
        <div key={i} className="rounded bg-white px-3 py-1.5 font-mono text-xs text-neutral-600">
          {line}
        </div>
      ))}
    </div>
  );
}

function LockedCtaButtons(props: {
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
        className="mt-4 inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-[#FA5D19] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_1px_2px_rgba(250,93,25,0.35),0_10px_24px_-8px_rgba(250,93,25,0.6)] transition hover:bg-[#E04D0E] disabled:opacity-60"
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
        className="mt-2.5 text-xs font-medium text-[#52525B] underline decoration-neutral-300 underline-offset-2 transition hover:text-[#0A0A0A] disabled:opacity-50"
      >
        Or call without paying first to test the $0.01 lock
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
      ? "Paywall Triggered · $0.01 Required to Unlock"
      : `API Locked · Costs $0.01 (≈ ₱${props.phpEstimate}) to unlock`;

  return (
    <div className="relative overflow-hidden rounded-xl border border-dashed border-neutral-300 bg-[#FAFAFA]">
      <BlurredReceiptBackdrop receiptText={props.receiptText} />
      <div className="relative z-10 flex min-h-[260px] flex-col items-center justify-center bg-white/80 px-5 py-7 text-center backdrop-blur-[2px]">
        <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[#FA5D19]/30 bg-[#FFF3ED] text-[#FA5D19]">
          <Lock className="h-5 w-5" />
        </span>
        <div className="mt-3 text-sm font-semibold text-[#0A0A0A]">{heading}</div>
        <p className="mt-1 max-w-sm text-xs text-[#52525B]">
          Click once to pay $0.01 from the sandbox customer wallet—no credit card or network fees.
        </p>
        <LockedCtaButtons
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
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-neutral-200 pb-3.5">
      <div className="flex items-center gap-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FFF3ED] text-[#FA5D19]">
          <Receipt className="h-4 w-4" />
        </span>
        <div>
          <h2 className="text-sm font-semibold text-[#0A0A0A]">ReceiptAI — Customer App View</h2>
          <p className="text-[11px] text-[#52525B]">Calling your paid receipt scanner endpoint</p>
        </div>
      </div>
      <span className="whitespace-nowrap rounded-full border border-neutral-200 bg-[#FAFAFA] px-2.5 py-0.5 font-mono text-[11px] text-[#52525B]">
        POST /api/demo/receipt-ocr
      </span>
    </div>
  );
}

function ActionErrorBanner(props: { error: string; busy: boolean; onRetry: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
      <div className="flex min-w-0 items-start gap-2">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
        <span>{props.error}</span>
      </div>
      <button
        type="button"
        onClick={props.onRetry}
        disabled={props.busy}
        className="shrink-0 rounded-full border border-rose-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
      >
        Retry
      </button>
    </div>
  );
}

export function CustomerReceiptClientCard(props: CustomerReceiptClientCardProps) {
  const rateNum = props.phpRate ? Number(props.phpRate.exchangeRate) : NaN;
  const phpEstimate = Number.isFinite(rateNum) ? (0.01 * rateNum).toFixed(2) : "0.64";

  return (
    <section className="flex flex-col space-y-4 rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-card sm:p-6">
      <ClientCardHeader />
      <ReceiptPickerRow receiptText={props.receiptText} onChangeReceipt={props.onChangeReceipt} />
      <ThreeBeatStrip stage={props.stage} />
      {props.paidResult ? (
        <UnlockedReceiptView
          paidResult={props.paidResult}
          onScanAnother={props.onReset}
          onNextStep={props.onNextStep}
        />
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
        <ActionErrorBanner
          error={props.actionError}
          busy={props.busy}
          onRetry={props.onPayAndUnlock}
        />
      )}
    </section>
  );
}
