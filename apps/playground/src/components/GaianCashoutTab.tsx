"use client";

import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { useCallback, useState } from "react";
import { CodeSnippetPanel } from "./CodeSnippetPanel";
import { StepHeaderBanner } from "./console/StepHeaderBanner";
import { UnderTheHoodDrawer } from "./console/UnderTheHoodDrawer";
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
  const res = await fetch("/api/gaian/verify-xdr", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ country: "PH", ...params }),
  });
  const data = (await res.json()) as GaianVerifyResponse;
  if (!res.ok || !data.ok) {
    throw new Error(data.message || `Payout safety check failed (HTTP ${res.status})`);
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
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GaianVerifyResponse | null>(null);

  const executeAudit = useCallback(
    async (tamperMemo: boolean) => {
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
    error,
    result,
    executeAudit,
  };
}

function Step3SplitColumns({
  props,
  m,
}: {
  props: GaianCashoutTabProps;
  m: ReturnType<typeof useGaianAuditModel>;
}) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
      <div className="min-w-0 lg:col-span-5">
        <PayoutPreviewCard
          qrString={m.qrString}
          onChangeQr={m.setQrString}
          usdcAmount={m.usdcAmount}
          onChangeAmount={m.setUsdcAmount}
          liveRate={props.liveRate}
          loadingRate={props.loadingRate}
          result={m.result}
          error={m.error}
          onLoadSampleQr={() => m.setQrString(SAMPLE_PH_QR)}
        />
      </div>
      <div className="min-w-0 lg:col-span-7">
        <SecurityPolicyCard
          busyMode={m.busyMode}
          result={m.result}
          onVerifyClean={() => void m.executeAudit(false)}
          onSimulateTamper={() => void m.executeAudit(true)}
        />
      </div>
    </div>
  );
}

function JourneyFinishBar({ onBackToStep1 }: { onBackToStep1: () => void }) {
  return (
    <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-slate-900/[0.08] bg-white px-5 py-4 shadow-card sm:flex-row sm:items-center">
      <div className="flex items-start gap-2.5">
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#059669]" />
        <div>
          <div className="text-sm font-semibold text-slate-950">
            That&apos;s the entire ReceiptAI business loop — from $0.01 call to safe Pesos.
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Want to test another receipt or replay the crash auto-refund? Jump to any step above.
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onBackToStep1}
        className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-[#F8FAFC] px-4 py-2 text-xs font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Replay from Step 1</span>
      </button>
    </div>
  );
}

export function GaianCashoutTab(props: GaianCashoutTabProps) {
  const m = useGaianAuditModel(props.onRateUpdate, props.onAuditCompleted);
  const proof = buildGaianProofBundle(m.result);
  const codeDrawer = (
    <div className="border-b border-[#1E293B]">
      <CodeSnippetPanel
        mode="cashout"
        priceUsd={m.usdcAmount || "5.00"}
        payTo={props.payTo}
        network={props.network}
      />
    </div>
  );

  return (
    <div className="space-y-6">
      <StepHeaderBanner
        title="3. Withdraw Earnings to GCash / QRPh"
        subtitle="Convert your API earnings into Philippine Pesos—and watch Tingi402 automatically catch and block a hacked withdrawal before you confirm."
        contextBanner="Now take the USDC your API earned and convert it to Philippine Pesos. Before signing any withdrawal, Tingi402 checks 6 safety rules so a hacked app can't swap your payout."
        poweredBy={["Gaian v2", "6-Point XDR Guard"]}
      />
      <Step3SplitColumns props={props} m={m} />
      <UnderTheHoodDrawer
        title="Under the Hood (For Judges & Devs) · 5-Line Guard Code & Raw XDR"
        subtitle="Inspect verifyGaianStellarTx() code, Gaian v2 ParseQR output, and unsigned Stellar XDR"
        proof={proof}
        extraContent={codeDrawer}
      />
      <JourneyFinishBar onBackToStep1={props.onBackToStep1} />
    </div>
  );
}
