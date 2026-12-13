"use client";

import { Loader2, ShieldCheck } from "lucide-react";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { ModuleWorkspaceLayout } from "./console/ModuleWorkspaceLayout";
import type { RawProofBundle } from "./console/types";
import { buildGaianProofBundle } from "./gaian/buildGaianProof";
import { PayoutPreviewCard } from "./gaian/PayoutPreviewCard";
import { SecurityPolicyCard } from "./gaian/SecurityPolicyCard";
import type { GaianRateUi, GaianVerifyResponse } from "./gaian/types";

const SAMPLE_PH_QR =
  "00020101021127580012com.p2pqrpay0111GXCHPHM2XXX0208999644030411091712345675204601653036085802PH5917TINGI402 DEV SHOP6006TAGUIG63040BF7";

interface GaianCashoutTabProps {
  liveRate: GaianRateUi | null;
  loadingRate: boolean;
  onRateUpdate: (rate: GaianRateUi) => void;
  onProofChange: (proof: RawProofBundle | null) => void;
  onOpenRawProof: () => void;
  inspector: ReactNode;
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
    throw new Error(data.message || `Gaian verification failed (HTTP ${res.status})`);
  }
  return data;
}

function useGaianAuditModel(
  onRateUpdate: (rate: GaianRateUi) => void,
  onProofChange: (proof: RawProofBundle | null) => void
) {
  const [qrString, setQrString] = useState(SAMPLE_PH_QR);
  const [usdcAmount, setUsdcAmount] = useState("5.00");
  const [busyMode, setBusyMode] = useState<"verify" | "tamper" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GaianVerifyResponse | null>(null);

  useEffect(() => {
    onProofChange(buildGaianProofBundle(result));
  }, [onProofChange, result]);

  const executeAudit = useCallback(
    async (tamperMemo: boolean) => {
      setBusyMode(tamperMemo ? "tamper" : "verify");
      setError(null);
      try {
        const res = await postGaianAudit({ qrString, usdcAmount, tamperMemo });
        setResult(res);
        if (res.rate) onRateUpdate(res.rate);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setBusyMode(null);
      }
    },
    [onRateUpdate, qrString, usdcAmount]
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

function VerifyPayoutButton({
  busyMode,
  onClick,
}: {
  busyMode: "verify" | "tamper" | null;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={Boolean(busyMode)}
      className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_1px_2px_rgba(37,99,235,0.28),0_8px_20px_-8px_rgba(37,99,235,0.5)] transition hover:bg-[#1D4ED8] disabled:opacity-50"
    >
      {busyMode === "verify" ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <ShieldCheck className="h-4 w-4" />
      )}
      {busyMode === "verify" ? "Verifying Payout..." : "Verify Clean Payout"}
    </button>
  );
}

export function GaianCashoutTab(props: GaianCashoutTabProps) {
  const m = useGaianAuditModel(props.onRateUpdate, props.onProofChange);

  return (
    <ModuleWorkspaceLayout
      title="QRPh Cash-Out"
      description="Convert earned Stellar USDC to Philippine QRPh or GCash payouts via Gaian v2, protected by a strict 6-point anti-blind-signing firewall."
      inspector={props.inspector}
      primaryAction={
        <VerifyPayoutButton busyMode={m.busyMode} onClick={() => void m.executeAudit(false)} />
      }
    >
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
      <SecurityPolicyCard
        busyMode={m.busyMode}
        result={m.result}
        onVerifyClean={() => void m.executeAudit(false)}
        onSimulateTamper={() => void m.executeAudit(true)}
        onOpenRawProof={props.onOpenRawProof}
      />
    </ModuleWorkspaceLayout>
  );
}
