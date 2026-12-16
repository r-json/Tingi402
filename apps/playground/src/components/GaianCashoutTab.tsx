"use client";

import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { DeveloperWorkbench } from "./console/DeveloperWorkbench";
import { fetchWithFriendlyTimeout, parseJsonResponseSafe } from "./console/fetchJsonWithTimeout";
import { StepHeaderBanner } from "./console/StepHeaderBanner";
import { buildGaianWorkbenchEvents } from "./gaian/buildGaianEvents";
import { buildGaianProofBundle } from "./gaian/buildGaianProof";
import { getGaianCorridor, type GaianCorridorId } from "./gaian/corridors";
import { PayoutPreviewCard } from "./gaian/PayoutPreviewCard";
import { SecurityPolicyCard } from "./gaian/SecurityPolicyCard";
import type { GaianRateUi, GaianVerifyResponse } from "./gaian/types";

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
  country: GaianCorridorId;
  qrString: string;
  usdcAmount: string;
  tamperMemo: boolean;
}): Promise<GaianVerifyResponse> {
  const res = await fetchWithFriendlyTimeout("/api/gaian/verify-xdr", {
    headers: { "content-type": "application/json" },
    body: JSON.stringify(params),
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

function useCorridorRate(
  country: GaianCorridorId,
  initialPhRate: GaianRateUi | null,
  loadingPhRate: boolean
) {
  const [rateByCountry, setRateByCountry] = useState<Partial<Record<GaianCorridorId, GaianRateUi>>>(
    {}
  );
  const [fetching, setFetching] = useState(false);

  useEffect(() => {
    if (country === "PH" || rateByCountry[country]) return;
    let active = true;
    setFetching(true);
    void fetch(`/api/gaian/rate?country=${country}&amountUsd=5.00`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { ok?: boolean; rate?: GaianRateUi | null } | null) => {
        if (active && data?.ok && data.rate) {
          setRateByCountry((prev) => ({ ...prev, [country]: data.rate! }));
        }
      })
      .catch(() => null)
      .finally(() => {
        if (active) setFetching(false);
      });
    return () => {
      active = false;
    };
  }, [country, rateByCountry]);

  const setRate = useCallback((code: GaianCorridorId, rate: GaianRateUi) => {
    setRateByCountry((prev) => ({ ...prev, [code]: rate }));
  }, []);

  const activeRate =
    country === "PH" ? (rateByCountry.PH ?? initialPhRate) : (rateByCountry[country] ?? null);
  const loading = country === "PH" ? loadingPhRate && !activeRate : fetching && !activeRate;
  return { activeRate, loading, setRate };
}

function useGaianExecution(params: {
  country: GaianCorridorId;
  qrString: string;
  usdcAmount: string;
  onSuccess: (res: GaianVerifyResponse) => void;
}) {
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
        const res = await postGaianAudit({
          country: params.country,
          qrString: params.qrString,
          usdcAmount: params.usdcAmount,
          tamperMemo,
        });
        setResult(res);
        params.onSuccess(res);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setBusyMode(null);
      }
    },
    [params]
  );

  const reset = useCallback(() => {
    setResult(null);
    setError(null);
  }, []);

  return { busyMode, lastTamper, error, result, executeAudit, reset };
}

function useGaianAuditModel(props: GaianCashoutTabProps) {
  const [country, setCountryState] = useState<GaianCorridorId>("PH");
  const [qrString, setQrString] = useState(getGaianCorridor("PH").sampleQr);
  const [usdcAmount, setUsdcAmount] = useState("5.00");
  const corridorRate = useCorridorRate(country, props.liveRate, props.loadingRate);

  const onSuccess = useCallback(
    (res: GaianVerifyResponse) => {
      if (res.rate) {
        corridorRate.setRate(country, res.rate);
        if (country === "PH") props.onRateUpdate(res.rate);
      }
      props.onAuditCompleted();
    },
    [corridorRate, country, props]
  );

  const exec = useGaianExecution({ country, qrString, usdcAmount, onSuccess });

  const selectCountry = useCallback(
    (next: GaianCorridorId) => {
      setCountryState(next);
      setQrString(getGaianCorridor(next).sampleQr);
      exec.reset();
    },
    [exec]
  );

  return {
    country,
    selectCountry,
    qrString,
    setQrString,
    usdcAmount,
    setUsdcAmount,
    busyMode: exec.busyMode,
    lastTamper: exec.lastTamper,
    error: exec.error,
    result: exec.result,
    activeRate: corridorRate.activeRate,
    loadingRate: corridorRate.loading,
    executeAudit: exec.executeAudit,
  };
}

function JourneyFinishBar({ onBackToStep1 }: { onBackToStep1: () => void }) {
  return (
    <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-dashed border-neutral-200 bg-white px-5 py-4 sm:flex-row sm:items-center">
      <div className="flex items-start gap-2.5">
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
        <div>
          <div className="text-sm font-semibold text-[#0A0A0A]">
            Complete ReceiptAI business loop — from $0.01 call to verified local currency.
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
        country={m.country}
        onSelectCountry={m.selectCountry}
        qrString={m.qrString}
        onChangeQr={m.setQrString}
        usdcAmount={m.usdcAmount}
        onChangeAmount={m.setUsdcAmount}
        liveRate={m.activeRate}
        loadingRate={m.loadingRate}
        result={m.result}
        error={m.error}
        busy={Boolean(m.busyMode)}
        onRetry={() => void m.executeAudit(m.lastTamper)}
        onLoadSampleQr={() => m.setQrString(getGaianCorridor(m.country).sampleQr)}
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
    country: m.country,
    usdcAmount: m.usdcAmount,
    liveRate: m.activeRate,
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
  const m = useGaianAuditModel(props);

  return (
    <div className="space-y-5">
      <StepHeaderBanner
        title="3. Cash Out Earnings Locally (APAC & LatAm)"
        subtitle="Convert USDC earnings into PHP (QRPh/GCash), BRL (PIX), COP, ARS, or THB (PromptPay) via live Gaian v2—and test how Tingi402 blocks a tampered payout before signing."
        contextBanner="Pick a live Gaian v2 corridor below (Philippines, Brazil, Colombia, Argentina, or Thailand). Before signing any withdrawal, Tingi402 verifies 6 XDR rules so a hacked app cannot alter your payout."
        poweredBy={["Gaian v2 (APAC & LatAm)", "6-Point Safety Guard"]}
      />
      <CashoutWorkspaceGrid tabProps={props} m={m} />
    </div>
  );
}
