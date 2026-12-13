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
import type { GaianQrInfoUi, GaianRateUi, GaianVerifyResponse } from "./types";

const PRESET_AMOUNTS = [
  { value: "1.00", label: "$1" },
  { value: "5.00", label: "$5" },
  { value: "10.00", label: "$10" },
] as const;

export interface PayoutPreviewCardProps {
  qrString: string;
  onChangeQr: (v: string) => void;
  usdcAmount: string;
  onChangeAmount: (v: string) => void;
  liveRate: GaianRateUi | null;
  loadingRate: boolean;
  result: GaianVerifyResponse | null;
  error: string | null;
  onLoadSampleQr: () => void;
}

function LiveConversionHeroBox(props: {
  liveRate: GaianRateUi | null;
  usdcAmount: string;
  loadingRate: boolean;
}) {
  const rateNum = props.liveRate ? Number(props.liveRate.exchangeRate) : null;
  const estPhp =
    rateNum !== null && Number.isFinite(rateNum)
      ? (Number(props.usdcAmount || "0") * rateNum).toLocaleString("en-PH", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })
      : "—";

  return (
    <div className="rounded-xl border border-emerald-200/80 bg-[#ECFDF5]/60 p-4">
      <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-slate-600">
        <span>Estimated Philippine Peso Payout</span>
        <span className="font-mono tabular-nums text-emerald-800">
          {props.loadingRate
            ? "Loading live rate..."
            : props.liveRate
              ? `1 USDC = ₱${Number(props.liveRate.exchangeRate).toFixed(2)}`
              : "Rate unavailable"}
        </span>
      </div>
      <div className="mt-2.5 flex flex-wrap items-center gap-2.5 font-mono text-lg font-semibold tabular-nums sm:text-xl">
        <span className="whitespace-nowrap text-slate-950">
          ${Number(props.usdcAmount || 0).toFixed(2)} USDC
        </span>
        <ArrowRight className="h-4 w-4 text-slate-400" />
        <span className="whitespace-nowrap text-[#059669]">₱{estPhp} PHP</span>
      </div>
      <div className="mt-2 text-[11px] text-slate-500">
        Live rate fetched from Gaian v2 (Philippine QRPh / GCash rail)
      </div>
    </div>
  );
}

function AmountSelectorRow(props: { usdcAmount: string; onChangeAmount: (v: string) => void }) {
  return (
    <div className="space-y-2">
      <div className="text-xs font-semibold text-slate-700">Choose Amount to Withdraw</div>
      <div className="flex flex-wrap items-center gap-2">
        {PRESET_AMOUNTS.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => props.onChangeAmount(item.value)}
            className={`whitespace-nowrap rounded-lg border px-4 py-2 font-mono text-xs font-semibold tabular-nums transition ${
              props.usdcAmount === item.value
                ? "border-[#2563EB] bg-[#2563EB] text-white shadow-2xs"
                : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:text-slate-950"
            }`}
          >
            {item.label}
          </button>
        ))}
        <div className="relative">
          <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 font-mono text-xs text-slate-400">
            $
          </span>
          <input
            type="text"
            value={props.usdcAmount}
            onChange={(e) => props.onChangeAmount(e.target.value)}
            aria-label="Custom USD withdrawal amount"
            className="w-24 rounded-lg border border-slate-200 bg-[#F8FAFC] py-2 pl-6 pr-2.5 font-mono text-xs tabular-nums text-slate-900 outline-none focus:border-blue-400 focus:bg-white"
          />
        </div>
      </div>
    </div>
  );
}

function MerchantQrSummary({ qrInfo }: { qrInfo?: GaianQrInfoUi }) {
  return (
    <div className="flex items-start justify-between gap-2">
      <div className="flex items-center gap-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#2563EB]">
          <QrCode className="h-4 w-4" />
        </span>
        <div>
          <div className="text-xs font-semibold text-slate-950">
            {qrInfo ? qrInfo.qrProvider.toUpperCase() : "Sample PH Merchant QR"}
          </div>
          <div className="text-[11px] text-slate-500">
            {qrInfo
              ? `Account ${qrInfo.accountNumber} · ${qrInfo.country}`
              : "Tingi402 Dev Shop · Taguig, PH (QRPh / GCash)"}
          </div>
        </div>
      </div>
      {qrInfo && (
        <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-emerald-200 bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-semibold text-[#059669]">
          <CheckCircle2 className="h-3 w-3" />
          Verified QR
        </span>
      )}
    </div>
  );
}

function MerchantQrFooterControls(props: {
  showRaw: boolean;
  onToggleRaw: () => void;
  onLoadSampleQr: () => void;
}) {
  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-2.5 text-[11px]">
      <button
        type="button"
        onClick={props.onToggleRaw}
        className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-950"
      >
        {props.showRaw ? (
          <ChevronDown className="h-3.5 w-3.5" />
        ) : (
          <ChevronRight className="h-3.5 w-3.5" />
        )}
        <span>{props.showRaw ? "Hide raw QR payload" : "Paste your own PH QR payload"}</span>
      </button>
      <button
        type="button"
        onClick={props.onLoadSampleQr}
        className="inline-flex items-center gap-1 font-medium text-[#2563EB] hover:underline"
      >
        <RotateCcw className="h-3 w-3" />
        <span>Reset sample</span>
      </button>
    </div>
  );
}

function MerchantQrBox(props: {
  qrString: string;
  qrInfo?: GaianQrInfoUi;
  onChangeQr: (v: string) => void;
  onLoadSampleQr: () => void;
}) {
  const [showRaw, setShowRaw] = useState(false);

  return (
    <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5">
      <MerchantQrSummary qrInfo={props.qrInfo} />
      <MerchantQrFooterControls
        showRaw={showRaw}
        onToggleRaw={() => setShowRaw((v) => !v)}
        onLoadSampleQr={props.onLoadSampleQr}
      />
      {showRaw && (
        <textarea
          rows={3}
          value={props.qrString}
          onChange={(e) => props.onChangeQr(e.target.value)}
          className="mt-2.5 w-full rounded-lg border border-slate-200 bg-white p-2.5 font-mono text-[11px] text-slate-800 outline-none focus:border-blue-400"
          placeholder="Paste Philippine QRPh or GCash EMVCo QR text..."
        />
      )}
    </div>
  );
}

function CalmSandboxNotice({
  quoteOutcome,
}: {
  quoteOutcome?: GaianVerifyResponse["quoteOutcome"];
}) {
  if (quoteOutcome?.errorCode !== "gaian_kyc_required") return null;
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50/80 px-3.5 py-3 text-xs leading-relaxed text-sky-900">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
      <p>
        Live QR verification and Peso rate came directly from Gaian v2. Because this public demo
        doesn&apos;t use personal KYC details, Tingi402 replays an identical payout locally so you
        can test all 6 safety checks safely.
      </p>
    </div>
  );
}

export function PayoutPreviewCard(props: PayoutPreviewCardProps) {
  return (
    <section className="space-y-4 rounded-2xl border border-slate-900/[0.08] bg-white p-5 shadow-card sm:p-6">
      <div className="border-b border-slate-100 pb-3.5">
        <h2 className="text-sm font-semibold text-slate-950">Withdraw to Philippine QR</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Pick how much USDC to convert into Philippine Pesos via QRPh / GCash.
        </p>
      </div>
      <AmountSelectorRow usdcAmount={props.usdcAmount} onChangeAmount={props.onChangeAmount} />
      <LiveConversionHeroBox
        liveRate={props.liveRate}
        usdcAmount={props.usdcAmount}
        loadingRate={props.loadingRate}
      />
      <MerchantQrBox
        qrString={props.qrString}
        qrInfo={props.result?.qrInfo}
        onChangeQr={props.onChangeQr}
        onLoadSampleQr={props.onLoadSampleQr}
      />
      <CalmSandboxNotice quoteOutcome={props.result?.quoteOutcome} />
      {props.error && (
        <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-[#FFF1F2] px-3.5 py-2.5 text-xs text-rose-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#E11D48]" />
          <span>{props.error}</span>
        </div>
      )}
    </section>
  );
}
