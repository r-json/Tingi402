"use client";

import { AlertTriangle, ArrowRight, CheckCircle2, Info, QrCode } from "lucide-react";
import type { GaianQrInfoUi, GaianRateUi, GaianVerifyResponse } from "./types";

const PRESET_AMOUNTS = ["1.00", "5.00", "10.00"];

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

function FxRateBadges({
  liveRate,
  loadingRate,
}: {
  liveRate: GaianRateUi | null;
  loadingRate: boolean;
}) {
  if (loadingRate) return <span>Fetching live Gaian v2 FX...</span>;
  if (!liveRate) return <span className="text-amber-800">Gaian FX unavailable</span>;
  return (
    <>
      <span className="rounded border border-slate-200 bg-white px-2 py-0.5">
        1 USDC = ₱{Number(liveRate.exchangeRate).toFixed(4)}
      </span>
      <span className="rounded border border-slate-200 bg-white px-2 py-0.5">
        Route #{liveRate.routeId}
      </span>
    </>
  );
}

function FxConversionBanner({
  liveRate,
  usdcAmount,
  loadingRate,
}: {
  liveRate: GaianRateUi | null;
  usdcAmount: string;
  loadingRate: boolean;
}) {
  const rateNum = liveRate ? Number(liveRate.exchangeRate) : null;
  const estPhp =
    rateNum !== null && Number.isFinite(rateNum)
      ? (Number(usdcAmount || "0") * rateNum).toLocaleString("en-PH", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })
      : "—";

  return (
    <div className="rounded-lg border border-slate-200 bg-[#F5F7FA] p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono text-sm font-semibold tabular-nums text-slate-950">
          <span className="whitespace-nowrap">${Number(usdcAmount || 0).toFixed(2)} USDC</span>
          <ArrowRight className="h-4 w-4 text-slate-400" />
          <span className="whitespace-nowrap text-[#059669]">₱{estPhp} PHP</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums text-slate-600">
          <FxRateBadges liveRate={liveRate} loadingRate={loadingRate} />
        </div>
      </div>
    </div>
  );
}

function ParsedMerchantRow({ qrInfo }: { qrInfo: GaianQrInfoUi }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs">
      <div className="flex items-center gap-2 text-emerald-800">
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
        <span>
          Parsed Merchant:{" "}
          <strong className="font-semibold">{qrInfo.qrProvider.toUpperCase()}</strong> ·{" "}
          <span className="font-mono">{qrInfo.bankBin}</span> ·{" "}
          <span className="font-mono">{qrInfo.accountNumber}</span> ({qrInfo.country})
        </span>
      </div>
      <span className="rounded-full border border-emerald-200 bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700">
        Gaian v2 Verified
      </span>
    </div>
  );
}

function KycSandboxCallout({
  quoteOutcome,
}: {
  quoteOutcome: GaianVerifyResponse["quoteOutcome"];
}) {
  if (quoteOutcome?.errorCode !== "gaian_kyc_required") return null;
  return (
    <div className="flex items-start gap-2.5 rounded-lg border border-sky-200 bg-sky-50 px-3.5 py-3 text-xs leading-relaxed text-sky-800">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
      <p>
        Live QR parsing and PHP rate fetched from Gaian v2. Non-KYC Testnet sandbox automatically
        switches to deterministic Stellar XDR replay for security verification.
      </p>
    </div>
  );
}

function AmountPresetRow({
  usdcAmount,
  onChangeAmount,
}: {
  usdcAmount: string;
  onChangeAmount: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs font-medium text-slate-600">Payout Amount (USDC)</span>
      <div className="flex items-center gap-1.5">
        {PRESET_AMOUNTS.map((amt) => (
          <button
            key={amt}
            type="button"
            onClick={() => onChangeAmount(amt)}
            className={`rounded-md border px-2.5 py-1 font-mono text-xs tabular-nums transition ${
              usdcAmount === amt
                ? "border-slate-900 bg-slate-900 text-white"
                : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
            }`}
          >
            ${amt}
          </button>
        ))}
        <input
          type="text"
          value={usdcAmount}
          onChange={(e) => onChangeAmount(e.target.value)}
          aria-label="Custom USDC amount"
          className="w-20 rounded-md border border-slate-200 bg-white px-2.5 py-1 font-mono text-xs tabular-nums text-slate-900 outline-none focus:border-slate-400"
        />
      </div>
    </div>
  );
}

function PreviewHeaderRow({ onLoadSampleQr }: { onLoadSampleQr: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h2 className="text-sm font-semibold text-slate-900">Step 1 · Payout Preview</h2>
        <p className="text-xs text-slate-500">
          Philippine QRPh / GCash EMVCo payload &amp; live Gaian v2 FX (Chain 148)
        </p>
      </div>
      <button
        type="button"
        onClick={onLoadSampleQr}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
      >
        <QrCode className="h-4 w-4 text-slate-500" />
        Load Sample PH Merchant QR
      </button>
    </div>
  );
}

export function PayoutPreviewCard(props: PayoutPreviewCardProps) {
  return (
    <section className="space-y-4 rounded-xl border border-slate-900/[0.08] bg-white p-5 shadow-card">
      <PreviewHeaderRow onLoadSampleQr={props.onLoadSampleQr} />
      <textarea
        rows={2}
        value={props.qrString}
        onChange={(e) => props.onChangeQr(e.target.value)}
        className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2.5 font-mono text-xs text-slate-800 outline-none focus:border-slate-400 focus:bg-white"
        placeholder="Paste Philippine QRPh or GCash EMVCo QR payload..."
      />
      <AmountPresetRow usdcAmount={props.usdcAmount} onChangeAmount={props.onChangeAmount} />
      <FxConversionBanner
        liveRate={props.liveRate}
        usdcAmount={props.usdcAmount}
        loadingRate={props.loadingRate}
      />
      {props.result?.qrInfo && <ParsedMerchantRow qrInfo={props.result.qrInfo} />}
      {props.result && <KycSandboxCallout quoteOutcome={props.result.quoteOutcome} />}
      {props.error && (
        <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{props.error}</span>
        </div>
      )}
    </section>
  );
}
