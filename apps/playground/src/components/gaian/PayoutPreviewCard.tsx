"use client";

import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Info,
  QrCode,
  RotateCcw,
} from "lucide-react";
import { useState } from "react";
import {
  formatCorridorFiat,
  GAIAN_CORRIDORS,
  getGaianCorridor,
  type GaianCorridorId,
  type GaianCorridorMeta,
} from "./corridors";
import type { GaianQrInfoUi, GaianRateUi, GaianVerifyResponse } from "./types";

const PRESET_AMOUNTS = [
  { value: "1.00", label: "$1" },
  { value: "5.00", label: "$5" },
  { value: "10.00", label: "$10" },
] as const;

export interface PayoutPreviewCardProps {
  country: GaianCorridorId;
  onSelectCountry: (country: GaianCorridorId) => void;
  qrString: string;
  onChangeQr: (v: string) => void;
  usdcAmount: string;
  onChangeAmount: (v: string) => void;
  liveRate: GaianRateUi | null;
  loadingRate: boolean;
  result: GaianVerifyResponse | null;
  error: string | null;
  busy?: boolean;
  onRetry?: () => void;
  onLoadSampleQr: () => void;
}

function CorridorSelectorRow(props: {
  country: GaianCorridorId;
  onSelectCountry: (country: GaianCorridorId) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#0A0A0A]">Cash-out corridor (Gaian v2)</span>
        <div className="flex flex-wrap items-center gap-1.5">
          {GAIAN_CORRIDORS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => props.onSelectCountry(item.id)}
              className={`whitespace-nowrap rounded-full border px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
                props.country === item.id
                  ? "border-[#FA5D19] bg-[#FFF3ED] text-[#C2410C]"
                  : "border-neutral-200 bg-white text-[#52525B] hover:border-neutral-300 hover:text-[#0A0A0A]"
              }`}
            >
              {item.id} · {item.currency}
            </button>
          ))}
        </div>
      </div>
      <p className="text-[11px] text-[#52525B]">
        Live Gaian v2 rails: APAC (PHP, THB) &amp; LatAm (BRL PIX, COP, ARS). Chile (CLP) &amp;
        Türkiye (TRY) off-ramps route via Stellar SEP-24/SEP-31 anchors.
      </p>
    </div>
  );
}

function LiveConversionHeroBox(props: {
  corridor: GaianCorridorMeta;
  liveRate: GaianRateUi | null;
  usdcAmount: string;
  loadingRate: boolean;
}) {
  const rateNum = props.liveRate ? Number(props.liveRate.exchangeRate) : null;
  const estFiat =
    rateNum !== null && Number.isFinite(rateNum)
      ? formatCorridorFiat(Number(props.usdcAmount || "0") * rateNum, props.corridor)
      : "—";

  return (
    <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-[#52525B]">
        <span>Estimated {props.corridor.currencyName} Payout</span>
        <span className="whitespace-nowrap font-mono tabular-nums text-emerald-800">
          {props.loadingRate
            ? "Loading live rate..."
            : props.liveRate
              ? `1 USDC = ${props.corridor.symbol}${Number(props.liveRate.exchangeRate).toFixed(2)} ${props.corridor.currency}`
              : "Rate unavailable"}
        </span>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2.5 font-mono text-lg font-bold tabular-nums sm:text-xl">
        <span className="whitespace-nowrap text-[#0A0A0A]">
          ${Number(props.usdcAmount || 0).toFixed(2)} USDC
        </span>
        <ArrowRight className="h-4 w-4 text-neutral-400" />
        <span className="whitespace-nowrap text-emerald-600">{estFiat}</span>
      </div>
    </div>
  );
}

function AmountSelectorRow(props: { usdcAmount: string; onChangeAmount: (v: string) => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5">
      <span className="text-xs font-semibold text-[#0A0A0A]">Amount to withdraw</span>
      <div className="flex flex-wrap items-center gap-1.5">
        {PRESET_AMOUNTS.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => props.onChangeAmount(item.value)}
            className={`whitespace-nowrap rounded-full border px-3.5 py-1.5 font-mono text-xs font-semibold tabular-nums transition ${
              props.usdcAmount === item.value
                ? "border-[#FA5D19] bg-[#FA5D19] text-white"
                : "border-neutral-200 bg-white text-[#52525B] hover:border-neutral-300 hover:text-[#0A0A0A]"
            }`}
          >
            {item.label}
          </button>
        ))}
        <div className="relative">
          <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 font-mono text-xs text-neutral-400">
            $
          </span>
          <input
            type="text"
            value={props.usdcAmount}
            onChange={(e) => props.onChangeAmount(e.target.value)}
            aria-label="Custom USD withdrawal amount"
            className="w-20 rounded-full border border-neutral-200 bg-[#FAFAFA] py-1.5 pl-6 pr-2.5 font-mono text-xs tabular-nums text-[#0A0A0A] outline-none focus:border-[#FA5D19] focus:bg-white"
          />
        </div>
      </div>
    </div>
  );
}

function MerchantQrIdentity(props: { corridor: GaianCorridorMeta; qrInfo?: GaianQrInfoUi }) {
  const { corridor, qrInfo } = props;
  const providerTitle =
    qrInfo?.qrProvider && qrInfo.qrProvider !== "unknown"
      ? qrInfo.qrProvider.toUpperCase()
      : corridor.merchantLabel;
  const subtitle = qrInfo?.accountNumber
    ? `Account ${qrInfo.accountNumber} · ${qrInfo.country || corridor.id}`
    : `${corridor.cityLabel} · Sample ${corridor.railLabel} Merchant`;

  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-white text-[#FA5D19]">
        <QrCode className="h-4 w-4" />
      </span>
      <div>
        <div className="text-xs font-semibold text-[#0A0A0A]">{providerTitle}</div>
        <div className="text-[11px] text-[#52525B]">{subtitle}</div>
      </div>
    </div>
  );
}

function MerchantQrHeader(props: {
  corridor: GaianCorridorMeta;
  qrInfo?: GaianQrInfoUi;
  onLoadSampleQr: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <MerchantQrIdentity corridor={props.corridor} qrInfo={props.qrInfo} />
      <div className="flex items-center gap-2">
        {props.qrInfo && (
          <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
            <CheckCircle2 className="h-3 w-3" />
            Verified QR
          </span>
        )}
        <button
          type="button"
          onClick={props.onLoadSampleQr}
          className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-neutral-200 bg-white px-2.5 py-1 text-[11px] font-medium text-[#0A0A0A] transition hover:border-neutral-300"
        >
          <RotateCcw className="h-3 w-3 text-[#FA5D19]" />
          <span>Load Sample {props.corridor.id} QR</span>
        </button>
      </div>
    </div>
  );
}

function MerchantQrBox(props: {
  corridor: GaianCorridorMeta;
  qrString: string;
  qrInfo?: GaianQrInfoUi;
  onChangeQr: (v: string) => void;
  onLoadSampleQr: () => void;
}) {
  const [showRaw, setShowRaw] = useState(false);
  const ToggleIcon = showRaw ? ChevronDown : ChevronRight;
  const toggleLabel = showRaw
    ? "Hide raw QR string"
    : `Paste your own ${props.corridor.railLabel} payload`;

  return (
    <div className="rounded-xl border border-neutral-200 bg-[#FAFAFA] p-3.5">
      <MerchantQrHeader
        corridor={props.corridor}
        qrInfo={props.qrInfo}
        onLoadSampleQr={props.onLoadSampleQr}
      />
      <button
        type="button"
        onClick={() => setShowRaw((v) => !v)}
        className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#52525B] hover:text-[#0A0A0A]"
      >
        <ToggleIcon className="h-3.5 w-3.5" />
        <span>{toggleLabel}</span>
      </button>
      {showRaw && (
        <textarea
          rows={3}
          value={props.qrString}
          onChange={(e) => props.onChangeQr(e.target.value)}
          className="mt-2 w-full rounded-lg border border-neutral-200 bg-white p-2.5 font-mono text-[11px] text-[#0A0A0A] outline-none focus:border-[#FA5D19]"
          placeholder={`Paste ${props.corridor.countryName} EMVCo QR text...`}
        />
      )}
    </div>
  );
}

function CalmSandboxNotice({
  corridor,
  quoteOutcome,
}: {
  corridor: GaianCorridorMeta;
  quoteOutcome?: GaianVerifyResponse["quoteOutcome"];
}) {
  if (quoteOutcome?.errorCode !== "gaian_kyc_required") return null;
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-neutral-200 bg-[#FAFAFA] px-3.5 py-2.5 text-xs leading-relaxed text-[#52525B]">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#FA5D19]" />
      <p>
        Live QR verification and {corridor.currency} FX rate came directly from Gaian v2. Because
        this public demo skips personal KYC, Tingi402 replays an identical Stellar deposit XDR
        locally so you can test all 6 safety rules safely.
      </p>
    </div>
  );
}

function PayoutErrorBanner(props: { error: string; busy?: boolean; onRetry?: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
      <div className="flex min-w-0 items-start gap-2">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
        <span>{props.error}</span>
      </div>
      {props.onRetry && (
        <button
          type="button"
          onClick={props.onRetry}
          disabled={props.busy}
          className="shrink-0 rounded-full border border-rose-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
        >
          Retry
        </button>
      )}
    </div>
  );
}

export function PayoutPreviewCard(props: PayoutPreviewCardProps) {
  const corridor = getGaianCorridor(props.country);
  return (
    <section className="space-y-4 rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-card">
      <CorridorSelectorRow country={props.country} onSelectCountry={props.onSelectCountry} />
      <AmountSelectorRow usdcAmount={props.usdcAmount} onChangeAmount={props.onChangeAmount} />
      <LiveConversionHeroBox
        corridor={corridor}
        liveRate={props.liveRate}
        usdcAmount={props.usdcAmount}
        loadingRate={props.loadingRate}
      />
      <MerchantQrBox
        corridor={corridor}
        qrString={props.qrString}
        qrInfo={props.result?.qrInfo}
        onChangeQr={props.onChangeQr}
        onLoadSampleQr={props.onLoadSampleQr}
      />
      <CalmSandboxNotice corridor={corridor} quoteOutcome={props.result?.quoteOutcome} />
      {props.error && (
        <PayoutErrorBanner error={props.error} busy={props.busy} onRetry={props.onRetry} />
      )}
    </section>
  );
}
