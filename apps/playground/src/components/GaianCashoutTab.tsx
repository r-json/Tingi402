"use client";

import { useCallback, useEffect, useState } from "react";
import { KycGateBanner } from "./gaian/KycGateBanner";
import { QrCashoutForm } from "./gaian/QrCashoutForm";
import type { GaianRateUi, GaianVerifyResponse } from "./gaian/types";
import { XdrSecurityAuditGrid } from "./gaian/XdrSecurityAuditGrid";

const SAMPLE_PH_QR =
  "00020101021127580012com.p2pqrpay0111GXCHPHM2XXX0208999644030411091712345675204601653036085802PH5917TINGI402 DEV SHOP6006TAGUIG63040BF7";

async function fetchLivePhRate(amountUsd: string): Promise<GaianRateUi | null> {
  const res = await fetch(`/api/gaian/rate?country=PH&amountUsd=${encodeURIComponent(amountUsd)}`, {
    cache: "no-store",
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { ok?: boolean; rate?: GaianRateUi | null };
  return data.ok ? (data.rate ?? null) : null;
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

function useLivePhRate() {
  const [liveRate, setLiveRate] = useState<GaianRateUi | null>(null);
  const [loadingRate, setLoadingRate] = useState(true);

  useEffect(() => {
    let active = true;
    void fetchLivePhRate("5.00")
      .then((rate) => {
        if (active) setLiveRate(rate);
      })
      .finally(() => {
        if (active) setLoadingRate(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return { liveRate, setLiveRate, loadingRate };
}

function useGaianCashoutModel() {
  const [qrString, setQrString] = useState(SAMPLE_PH_QR);
  const [usdcAmount, setUsdcAmount] = useState("5.00");
  const { liveRate, setLiveRate, loadingRate } = useLivePhRate();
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
        if (res.rate) setLiveRate(res.rate);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setBusyMode(null);
      }
    },
    [qrString, setLiveRate, usdcAmount]
  );

  return {
    qrString,
    setQrString,
    usdcAmount,
    setUsdcAmount,
    liveRate,
    loadingRate,
    busyMode,
    error,
    result,
    executeAudit,
  };
}

export function GaianCashoutTab() {
  const m = useGaianCashoutModel();
  return (
    <div className="space-y-5">
      <QrCashoutForm
        qrString={m.qrString}
        onChangeQr={m.setQrString}
        usdcAmount={m.usdcAmount}
        onChangeAmount={m.setUsdcAmount}
        liveRate={m.liveRate}
        loadingRate={m.loadingRate}
        busyMode={m.busyMode}
        error={m.error}
        onLoadSampleQr={() => m.setQrString(SAMPLE_PH_QR)}
        onRunVerify={() => void m.executeAudit(false)}
        onRunTamperTest={() => void m.executeAudit(true)}
      />
      {m.result && <KycGateBanner result={m.result} />}
      {m.result && <XdrSecurityAuditGrid result={m.result} />}
    </div>
  );
}
