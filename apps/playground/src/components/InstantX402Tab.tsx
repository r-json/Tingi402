"use client";

import { ArrowRight, Loader2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ModuleWorkspaceLayout } from "./console/ModuleWorkspaceLayout";
import type { RawProofBundle } from "./console/types";
import type { GaianRateUi } from "./gaian/types";
import type { LedgerDeltaEvent } from "./wallet/types";
import { buildX402ProofBundle } from "./x402/buildX402Proof";
import { PricingContextStrip } from "./x402/PricingContextStrip";
import { ReceiptSummaryCard } from "./x402/ReceiptSummaryCard";
import {
  decodeBase64Json,
  SAMPLE_RECEIPTS,
  type DecodedPaymentRequired,
  type PaidExecutionState,
  type Probe402State,
  type ReflectorOraclePayload,
  type X402Stage,
} from "./x402/types";
import { X402TimelineCard } from "./x402/X402TimelineCard";

interface InstantX402TabProps {
  oracle: ReflectorOraclePayload | null;
  oracleLoading: boolean;
  oracleError: string | null;
  phpRate: GaianRateUi | null;
  onRefreshOracle: () => void;
  onPaymentSettled: (delta: Omit<LedgerDeltaEvent, "id">) => void;
  onProofChange: (proof: RawProofBundle | null) => void;
  onOpenRawProof: () => void;
  inspector: ReactNode;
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
  if (!res.ok || !data.ok) throw new Error(data.message || `x402 failed (${res.status})`);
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

function useX402State(onProofChange: (proof: RawProofBundle | null) => void) {
  const [stage, setStage] = useState<X402Stage>("idle");
  const [probeResult, setProbeResult] = useState<Probe402State | null>(null);
  const [paidResult, setPaidResult] = useState<PaidExecutionState | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    onProofChange(buildX402ProofBundle(probeResult, paidResult));
  }, [onProofChange, paidResult, probeResult]);

  const clearTimer = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  return {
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
  };
}

function useX402Runner(state: ReturnType<typeof useX402State>) {
  return useCallback(
    async (fn: () => Promise<void>) => {
      state.setActionError(null);
      try {
        await fn();
      } catch (err) {
        state.clearTimer();
        state.setActionError(err instanceof Error ? err.message : String(err));
        state.setStage("error");
      }
    },
    [state]
  );
}

function useX402Settle(
  receiptText: string,
  state: ReturnType<typeof useX402State>,
  onPaymentSettled: (delta: Omit<LedgerDeltaEvent, "id">) => void
) {
  return useCallback(async () => {
    state.setStage("signing");
    state.timerRef.current = setTimeout(() => state.setStage("settling"), 1500);
    const data = await fetchPaidSettlement(receiptText);
    state.clearTimer();
    state.setPaidResult(data);
    const derivedProbe = toProbeFromChallenge(data);
    if (derivedProbe) state.setProbeResult(derivedProbe);
    state.setStage("settled");
    onPaymentSettled(X402_SETTLED_DELTA);
  }, [onPaymentSettled, receiptText, state]);
}

function useX402Actions(
  receiptText: string,
  state: ReturnType<typeof useX402State>,
  onPaymentSettled: (delta: Omit<LedgerDeltaEvent, "id">) => void
) {
  const runTask = useX402Runner(state);
  const executeSettle = useX402Settle(receiptText, state, onPaymentSettled);

  const probeStep = useCallback(async () => {
    state.setPaidResult(null);
    state.setStage("probing");
    state.setProbeResult(await fetchUnpaidProbe(receiptText));
  }, [receiptText, state]);

  const runProbeOnly = useCallback(
    () =>
      runTask(async () => {
        await probeStep();
        state.setStage("probed");
      }),
    [probeStep, runTask, state]
  );
  const runPayOnly = useCallback(() => runTask(executeSettle), [executeSettle, runTask]);
  const runFullPayment = useCallback(
    () =>
      runTask(async () => {
        await probeStep();
        await executeSettle();
      }),
    [executeSettle, probeStep, runTask]
  );

  return { runProbeOnly, runPayOnly, runFullPayment };
}

function RunPaymentButton({ busy, onClick }: { busy: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_1px_2px_rgba(37,99,235,0.28),0_8px_20px_-8px_rgba(37,99,235,0.5)] transition hover:bg-[#1D4ED8] disabled:opacity-50"
    >
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
      {busy ? "Settling on Stellar..." : "Run Live $0.01 Payment"}
    </button>
  );
}

export function InstantX402Tab(props: InstantX402TabProps) {
  const [receiptText, setReceiptText] = useState<string>(SAMPLE_RECEIPTS[0].text);
  const [stepMode, setStepMode] = useState(false);
  const state = useX402State(props.onProofChange);
  const actions = useX402Actions(receiptText, state, props.onPaymentSettled);
  const busy = state.stage === "probing" || state.stage === "signing" || state.stage === "settling";

  return (
    <ModuleWorkspaceLayout
      title="Pay-Per-Call (x402)"
      description="Inspired by Philippine tingi micro-retail, charge $0.01 USDC per API call on Stellar with zero buyer gas—no Stripe or credit cards required."
      inspector={props.inspector}
      primaryAction={<RunPaymentButton busy={busy} onClick={() => void actions.runFullPayment()} />}
    >
      <PricingContextStrip
        oracle={props.oracle}
        phpRate={props.phpRate}
        loading={props.oracleLoading}
        error={props.oracleError}
        onRefresh={props.onRefreshOracle}
      />
      <X402TimelineCard
        receiptText={receiptText}
        onChangeReceipt={setReceiptText}
        stage={state.stage}
        stepMode={stepMode}
        onToggleStepMode={() => setStepMode((v) => !v)}
        busy={busy}
        probeResult={state.probeResult}
        paidResult={state.paidResult}
        actionError={state.actionError}
        onProbe={() => void actions.runProbeOnly()}
        onPayOnly={() => void actions.runPayOnly()}
      />
      {state.paidResult && (
        <ReceiptSummaryCard paidResult={state.paidResult} onOpenRawProof={props.onOpenRawProof} />
      )}
    </ModuleWorkspaceLayout>
  );
}
