"use client";

import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { useCallback, useState } from "react";
import { DeveloperWorkbench } from "./console/DeveloperWorkbench";
import { fetchWithFriendlyTimeout, parseJsonResponseSafe } from "./console/fetchJsonWithTimeout";
import { StepHeaderBanner } from "./console/StepHeaderBanner";
import { buildGaianWorkbenchEvents } from "./gaian/buildGaianEvents";
import { buildGaianProofBundle } from "./gaian/buildGaianProof";
import { PayoutPreviewCard } from "./gaian/PayoutPreviewCard";
import { SecurityPolicyCard } from "./gaian/SecurityPolicyCard";
import type { GaianRateUi, GaianVerifyResponse } from "./gaian/types";

const SAMPLE_PH_QR =
  "00020101021127580012com.p2pqrpay0111GXCHPHM2XXX0208999644030411091712345675204601653036085802PH5917TINGI402 DEV SHOP6006TAGUIG63040BF7";

interface GaianCashoutTabProps {
  liveRate: GaianRateUi | null;
  loadingRate: boolean;
  payTo: string;
  network: string;
  onRateUpdate: (rate: GaianRateUi) => void;
  onAuditCompleted: () => void;
  onBackToStep1: () => void;
}

async function postGaianAudit(params: {
  qrString: string;
  usdcAmount: string;
  tamperMemo: boolean;
}): Promise<GaianVerifyResponse> {
  const res = await fetchWithFriendlyTimeout("/api/gaian/verify-xdr", {
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ country: "PH", ...params }),
    timeoutMs: 25_000,
    timeoutMessage: "Gaian v2 payout verification timed out. Click Retry to run the 6-point check.",
  });
  const data = await parseJsonResponseSafe<GaianVerifyResponse>(res);
  if (!res.ok || !data?.ok) {
    throw new Error(
      data?.message || `Payout safety check failed (HTTP ${res.status}). Click Retry.`
    );
  }
  return data;
}

function useGaianAuditModel(
  onRateUpdate: (rate: GaianRateUi) => void,
  onAuditCompleted: () => void
) {
  const [qrString, setQrString] = useState(SAMPLE_PH_QR);
  const [usdcAmount, setUsdcAmount] = useState("5.00");
  const [busyMode, setBusyMode] = useState<"verify" | "tamper" | null>(null);
  const [lastTamper, setLastTamper] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GaianVerifyResponse | null>(null);

  const executeAudit = useCallback(
    async (tamperMemo: boolean) => {
      setLastTamper(tamperMemo);
      setBusyMode(tamperMemo ? "tamper" : "verify");
      setError(null);
      try {
        const res = await postGaianAudit({ qrString, usdcAmount, tamperMemo });
        setResult(res);
        if (res.rate) onRateUpdate(res.rate);
        onAuditCompleted();
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setBusyMode(null);
      }
    },
    [onAuditCompleted, onRateUpdate, qrString, usdcAmount]
  );

  return {
    qrString,
    setQrString,
    usdcAmount,
    setUsdcAmount,
    busyMode,
    lastTamper,
    error,
    result,
    executeAudit,
  };
}

function JourneyFinishBar({ onBackToStep1 }: { onBackToStep1: () => void }) {
  return (
    <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-dashed border-neutral-200 bg-white px-5 py-4 sm:flex-row sm:items-center">
      <div className="flex items-start gap-2.5">
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
        <div>
          <div className="text-sm font-semibold text-[#0A0A0A]">
            Complete ReceiptAI business loop — from $0.01 call to safe Pesos.
          </div>
          <p className="mt-0.5 text-xs text-[#52525B]">
            Jump to any step above to test another receipt or replay the crash auto-refund.
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onBackToStep1}
        className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-neutral-200 bg-[#FAFAFA] px-4 py-2 text-xs font-semibold text-[#0A0A0A] transition hover:border-neutral-300 hover:bg-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Replay from Step 1</span>
      </button>
    </div>
  );
}

function CashoutStageColumn(props: {
  tabProps: GaianCashoutTabProps;
  m: ReturnType<typeof useGaianAuditModel>;
}) {
  const { tabProps, m } = props;
  return (
    <div className="min-w-0 space-y-4 lg:col-span-7">
      <PayoutPreviewCard
        qrString={m.qrString}
        onChangeQr={m.setQrString}
        usdcAmount={m.usdcAmount}
        onChangeAmount={m.setUsdcAmount}
        liveRate={tabProps.liveRate}
        loadingRate={tabProps.loadingRate}
        result={m.result}
        error={m.error}
        busy={Boolean(m.busyMode)}
        onRetry={() => void m.executeAudit(m.lastTamper)}
        onLoadSampleQr={() => m.setQrString(SAMPLE_PH_QR)}
      />
      <SecurityPolicyCard
        busyMode={m.busyMode}
        result={m.result}
        onVerifyClean={() => void m.executeAudit(false)}
        onSimulateTamper={() => void m.executeAudit(true)}
      />
      <JourneyFinishBar onBackToStep1={tabProps.onBackToStep1} />
    </div>
  );
}

function CashoutWorkspaceGrid(props: {
  tabProps: GaianCashoutTabProps;
  m: ReturnType<typeof useGaianAuditModel>;
}) {
  const { tabProps, m } = props;
  const proof = buildGaianProofBundle(m.result);
  const events = buildGaianWorkbenchEvents({
    usdcAmount: m.usdcAmount,
    liveRate: tabProps.liveRate,
    busyMode: m.busyMode,
    result: m.result,
  });

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
      <CashoutStageColumn tabProps={tabProps} m={m} />
      <div className="min-w-0 lg:col-span-5">
        <DeveloperWorkbench
          mode="cashout"
          priceUsd={m.usdcAmount || "5.00"}
          payTo={tabProps.payTo}
          network={tabProps.network}
          events={events}
          proof={proof}
        />
      </div>
    </div>
  );
}

export function GaianCashoutTab(props: GaianCashoutTabProps) {
  const m = useGaianAuditModel(props.onRateUpdate, props.onAuditCompleted);

  return (
    <div className="space-y-5">
      <StepHeaderBanner
        title="3. Cash Out Earnings to GCash / QRPh"
        subtitle="Convert your API earnings into Philippine Pesos—and test how Tingi402 catches and blocks a tampered payout before you confirm."
        contextBanner="Convert your API earnings into Philippine Pesos. Before signing any withdrawal, Tingi402 checks 6 safety rules so a hacked app cannot alter your payout."
        poweredBy={["Gaian v2", "6-Point Safety Guard"]}
      />
      <CashoutWorkspaceGrid tabProps={props} m={m} />
    </div>
  );
}
