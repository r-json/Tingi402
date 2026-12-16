"use client";

import { ArrowRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { DeveloperWorkbench } from "./console/DeveloperWorkbench";
import { fetchWithFriendlyTimeout, parseJsonResponseSafe } from "./console/fetchJsonWithTimeout";
import { StepHeaderBanner } from "./console/StepHeaderBanner";
import type { GaianRateUi } from "./gaian/types";
import type { LedgerDeltaEvent } from "./wallet/types";
import { buildX402WorkbenchEvents } from "./x402/buildX402Events";
import { buildX402ProofBundle } from "./x402/buildX402Proof";
import { CustomerReceiptClientCard } from "./x402/CustomerReceiptClientCard";
import { LiveRatesCard } from "./x402/LiveRatesCard";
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
  const res = await fetchWithFriendlyTimeout("/api/demo/receipt-ocr", {
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ receiptText }),
    timeoutMs: 18_000,
    timeoutMessage: "Timed out checking the $0.01 x402 paywall. Click Retry to try again.",
  });
  const rawHeader = res.headers.get("PAYMENT-REQUIRED");
  const decodedHeader = rawHeader ? decodeBase64Json<DecodedPaymentRequired>(rawHeader) : null;
  const body = await parseJsonResponseSafe<unknown>(res);
  return { status: res.status, rawHeader, decodedHeader, body };
}

async function fetchPaidSettlement(receiptText: string): Promise<PaidExecutionState> {
  const res = await fetchWithFriendlyTimeout("/api/demo/x402-pay", {
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ receiptText }),
    timeoutMs: 50_000,
    timeoutMessage:
      "Stellar Testnet facilitator took longer than expected. Click Retry to settle $0.01.",
  });
  const data = await parseJsonResponseSafe<PaidExecutionState>(res);
  if (!res.ok || !data?.ok) {
    throw new Error(
      data?.message || `Payment failed (HTTP ${res.status}). Click Retry to try again.`
    );
  }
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

function Step1NextBar({ onNextStep }: { onNextStep: () => void }) {
  return (
    <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-dashed border-neutral-200 bg-white px-5 py-4 sm:flex-row sm:items-center">
      <div>
        <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
          Next Step in ReceiptAI
        </div>
        <div className="mt-0.5 text-sm font-semibold text-[#0A0A0A]">
          What happens if a client pays $1.00 for a heavy job and your server crashes?
        </div>
      </div>
      <button
        type="button"
        onClick={onNextStep}
        className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#0A0A0A] px-4 py-2 text-xs font-semibold text-white transition hover:bg-neutral-800"
      >
        <span>Continue to Step 2</span>
        <ArrowRight className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function Step1StageColumn(props: {
  tabProps: InstantX402TabProps;
  s: ReturnType<typeof useX402State>;
  actions: ReturnType<typeof useX402Actions>;
}) {
  const { tabProps, s, actions } = props;
  const busy = s.stage === "probing" || s.stage === "signing" || s.stage === "settling";

  return (
    <div className="min-w-0 space-y-4 lg:col-span-7">
      <CustomerReceiptClientCard
        receiptText={s.receiptText}
        onChangeReceipt={s.setReceiptText}
        stage={s.stage}
        busy={busy}
        paidResult={s.paidResult}
        phpRate={tabProps.phpRate}
        actionError={s.actionError}
        onPayAndUnlock={() => void actions.runPayAndUnlock()}
        onTestLockedState={() => void actions.runProbeOnly()}
        onReset={s.resetView}
        onNextStep={tabProps.onNextStep}
      />
      <LiveRatesCard
        oracle={tabProps.oracle}
        phpRate={tabProps.phpRate}
        oracleLoading={tabProps.oracleLoading}
        oracleError={tabProps.oracleError}
        onRefreshOracle={tabProps.onRefreshOracle}
      />
      <Step1NextBar onNextStep={tabProps.onNextStep} />
    </div>
  );
}

function Step1WorkspaceGrid(props: {
  tabProps: InstantX402TabProps;
  s: ReturnType<typeof useX402State>;
  actions: ReturnType<typeof useX402Actions>;
}) {
  const { tabProps, s } = props;
  const proof = buildX402ProofBundle(s.probeResult, s.paidResult);
  const events = buildX402WorkbenchEvents(s);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
      <Step1StageColumn {...props} />
      <div className="min-w-0 lg:col-span-5">
        <DeveloperWorkbench
          mode="x402"
          priceUsd="0.01"
          payTo={tabProps.payTo}
          network={tabProps.network}
          events={events}
          proof={proof}
        />
      </div>
    </div>
  );
}

export function InstantX402Tab(props: InstantX402TabProps) {
  const s = useX402State();
  const actions = useX402Actions(s, props.onPaymentSettled);

  return (
    <div className="space-y-5">
      <StepHeaderBanner
        title="1. Charge $0.01 Per API Call"
        subtitle="Turn any API route into a paid endpoint in 5 lines. No Stripe, no subscriptions, no network fees for callers."
        contextBanner="Pretend you built an AI Receipt Scanner API. Click below to watch a customer hit your $0.01 paywall, pay automatically, and add +$0.01 to your earnings."
        poweredBy={["Stellar x402", "Reflector Oracle"]}
      />
      <Step1WorkspaceGrid tabProps={props} s={s} actions={actions} />
    </div>
  );
}
