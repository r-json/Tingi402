"use client";

import { ArrowRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { StepHeaderBanner } from "./console/StepHeaderBanner";
import type { GaianRateUi } from "./gaian/types";
import type { LedgerDeltaEvent } from "./wallet/types";
import { buildX402ProofBundle } from "./x402/buildX402Proof";
import { CustomerReceiptClientCard } from "./x402/CustomerReceiptClientCard";
import { DeveloperServerPanel } from "./x402/DeveloperServerPanel";
import {
  decodeBase64Json,
  SAMPLE_RECEIPTS,
  type DecodedPaymentRequired,
  type PaidExecutionState,
  type Probe402State,
  type ReflectorOraclePayload,
  type X402Stage,
} from "./x402/types";

interface InstantX402TabProps {
  oracle: ReflectorOraclePayload | null;
  oracleLoading: boolean;
  oracleError: string | null;
  phpRate: GaianRateUi | null;
  payTo: string;
  network: string;
  onRefreshOracle: () => void;
  onPaymentSettled: (delta: Omit<LedgerDeltaEvent, "id">) => void;
  onNextStep: () => void;
}

const X402_SETTLED_DELTA: Omit<LedgerDeltaEvent, "id"> = {
  buyerLabel: "-$0.01",
  buyerTone: "amber",
  sellerLabel: "+$0.01",
  sellerTone: "emerald",
};

async function fetchUnpaidProbe(receiptText: string): Promise<Probe402State> {
  const res = await fetch("/api/demo/receipt-ocr", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ receiptText }),
  });
  const rawHeader = res.headers.get("PAYMENT-REQUIRED");
  const decodedHeader = rawHeader ? decodeBase64Json<DecodedPaymentRequired>(rawHeader) : null;
  return { status: res.status, rawHeader, decodedHeader, body: await res.json().catch(() => null) };
}

async function fetchPaidSettlement(receiptText: string): Promise<PaidExecutionState> {
  const res = await fetch("/api/demo/x402-pay", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ receiptText }),
  });
  const data = (await res.json()) as PaidExecutionState;
  if (!res.ok || !data.ok) throw new Error(data.message || `Payment failed (HTTP ${res.status})`);
  return data;
}

function toProbeFromChallenge(data: PaidExecutionState): Probe402State | null {
  if (!data.challenge402) return null;
  return {
    status: data.challenge402.status,
    rawHeader: data.challenge402.rawPaymentRequiredHeader,
    decodedHeader: data.challenge402.decodedPaymentRequired as DecodedPaymentRequired,
    body: null,
  };
}

function useX402State() {
  const [receiptText, setReceiptTextState] = useState<string>(SAMPLE_RECEIPTS[0].text);
  const [stage, setStage] = useState<X402Stage>("idle");
  const [probeResult, setProbeResult] = useState<Probe402State | null>(null);
  const [paidResult, setPaidResult] = useState<PaidExecutionState | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);
  useEffect(() => clearTimer, [clearTimer]);

  const resetView = useCallback(() => {
    setStage("idle");
    setPaidResult(null);
    setActionError(null);
  }, []);
  const setReceiptText = useCallback(
    (next: string) => {
      setReceiptTextState(next);
      resetView();
    },
    [resetView]
  );

  return {
    receiptText,
    setReceiptText,
    stage,
    setStage,
    probeResult,
    setProbeResult,
    paidResult,
    setPaidResult,
    actionError,
    setActionError,
    timerRef,
    clearTimer,
    resetView,
  };
}

function useX402Actions(
  s: ReturnType<typeof useX402State>,
  onPaymentSettled: (delta: Omit<LedgerDeltaEvent, "id">) => void
) {
  const runProbeOnly = useCallback(async () => {
    s.setActionError(null);
    s.setPaidResult(null);
    s.setStage("probing");
    try {
      s.setProbeResult(await fetchUnpaidProbe(s.receiptText));
      s.setStage("probed");
    } catch (err) {
      s.setActionError(err instanceof Error ? err.message : String(err));
      s.setStage("error");
    }
  }, [s]);

  const runPayAndUnlock = useCallback(async () => {
    s.setActionError(null);
    s.setPaidResult(null);
    s.setStage("probing");
    try {
      s.setProbeResult(await fetchUnpaidProbe(s.receiptText));
      s.setStage("signing");
      s.timerRef.current = setTimeout(() => s.setStage("settling"), 1400);
      const data = await fetchPaidSettlement(s.receiptText);
      s.clearTimer();
      s.setPaidResult(data);
      const challenge = toProbeFromChallenge(data);
      if (challenge) s.setProbeResult(challenge);
      s.setStage("settled");
      onPaymentSettled(X402_SETTLED_DELTA);
    } catch (err) {
      s.clearTimer();
      s.setActionError(err instanceof Error ? err.message : String(err));
      s.setStage("error");
    }
  }, [onPaymentSettled, s]);

  return { runProbeOnly, runPayAndUnlock };
}

function NextStepBar({ onNextStep }: { onNextStep: () => void }) {
  return (
    <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-slate-900/[0.08] bg-white px-5 py-4 shadow-card sm:flex-row sm:items-center">
      <div>
        <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">
          Next Chapter in Your API Business
        </div>
        <div className="mt-0.5 text-sm font-semibold text-slate-950">
          What if a customer pays $1.00 for a bigger job and your server crashes?
        </div>
      </div>
      <button
        type="button"
        onClick={onNextStep}
        className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-slate-950 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800"
      >
        <span>Next: Step 2 — What if a big $1.00 job crashes?</span>
        <ArrowRight className="h-4 w-4" />
      </button>
    </div>
  );
}

function Step1SplitColumns({
  props,
  s,
  actions,
}: {
  props: InstantX402TabProps;
  s: ReturnType<typeof useX402State>;
  actions: ReturnType<typeof useX402Actions>;
}) {
  const busy = s.stage === "probing" || s.stage === "signing" || s.stage === "settling";
  const proof = buildX402ProofBundle(s.probeResult, s.paidResult);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
      <div className="min-w-0 lg:col-span-6">
        <CustomerReceiptClientCard
          receiptText={s.receiptText}
          onChangeReceipt={s.setReceiptText}
          stage={s.stage}
          busy={busy}
          paidResult={s.paidResult}
          phpRate={props.phpRate}
          actionError={s.actionError}
          onPayAndUnlock={() => void actions.runPayAndUnlock()}
          onTestLockedState={() => void actions.runProbeOnly()}
          onReset={s.resetView}
        />
      </div>
      <div className="min-w-0 lg:col-span-6">
        <DeveloperServerPanel {...props} paidResult={s.paidResult} proof={proof} />
      </div>
    </div>
  );
}

export function InstantX402Tab(props: InstantX402TabProps) {
  const s = useX402State();
  const actions = useX402Actions(s, props.onPaymentSettled);

  return (
    <div className="space-y-6">
      <StepHeaderBanner
        title="1. Charge $0.01 Per API Call"
        subtitle="Turn any API route into a paid endpoint in 5 lines. No Stripe, no monthly plans, no network fees for your users."
        contextBanner="Pretend you built an AI Receipt Scanner API. Click below to watch a customer call your API, hit your $0.01 paywall, pay automatically, and put $0.01 into your balance."
        poweredBy={["Stellar x402", "Reflector Oracle"]}
      />
      <Step1SplitColumns props={props} s={s} actions={actions} />
      <NextStepBar onNextStep={props.onNextStep} />
    </div>
  );
}
