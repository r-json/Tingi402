"use client";

import { AlertTriangle, QrCode, ShieldCheck, Sparkles } from "lucide-react";
import type { GaianRateUi } from "./types";

const PRESET_AMOUNTS = ["1.00", "5.00", "10.00"];

export interface QrCashoutFormProps {
  qrString: string;
  onChangeQr: (v: string) => void;
  usdcAmount: string;
  onChangeAmount: (v: string) => void;
  liveRate: GaianRateUi | null;
  loadingRate: boolean;
  busyMode: "verify" | "tamper" | null;
  error: string | null;
  onLoadSampleQr: () => void;
  onRunVerify: () => void;
  onRunTamperTest: () => void;
}

function LiveFxBanner({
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
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-sky-500/25 bg-sky-500/10 px-3.5 py-2.5 text-xs">
      <div className="text-sky-200">
        <span className="font-semibold">Live Gaian v2 FX (PH · Chain 148):</span>{" "}
        {loadingRate
          ? "Fetching live USDC/PHP..."
          : liveRate
            ? `1 USDC = ₱${liveRate.exchangeRate} PHP (route #${liveRate.routeId})`
            : "Configure GAIAN_API_KEY + GAIAN_API_SECRET"}
      </div>
      <div className="font-mono font-semibold text-white">
        ${usdcAmount || "0.00"} USDC ≈ ₱{estPhp} PHP
      </div>
    </div>
  );
}

function AmountSelectorRow({
  usdcAmount,
  onChangeAmount,
}: {
  usdcAmount: string;
  onChangeAmount: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs text-zinc-400">Cash-Out Amount (USDC):</span>
      {PRESET_AMOUNTS.map((amt) => (
        <button
          key={amt}
          type="button"
          onClick={() => onChangeAmount(amt)}
          className={`rounded-md border px-2.5 py-1 font-mono text-xs transition ${
            usdcAmount === amt
              ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-200"
              : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200"
          }`}
        >
          ${amt}
        </button>
      ))}
      <input
        type="text"
        value={usdcAmount}
        onChange={(e) => onChangeAmount(e.target.value)}
        className="w-24 rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1 font-mono text-xs text-white focus:border-emerald-500/50 focus:outline-none"
      />
    </div>
  );
}

function CashoutActionButtons(props: {
  busyMode: "verify" | "tamper" | null;
  onRunVerify: () => void;
  onRunTamperTest: () => void;
}) {
  const disabled = Boolean(props.busyMode);
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <button
        type="button"
        onClick={props.onRunVerify}
        disabled={disabled}
        className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-50"
      >
        <ShieldCheck className="h-4 w-4" />
        {props.busyMode === "verify"
          ? "Parsing QR & Auditing XDR..."
          : "1. Parse PH QR & Run 6-Point XDR Audit"}
      </button>
      <button
        type="button"
        onClick={props.onRunTamperTest}
        disabled={disabled}
        className="inline-flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/15 px-4 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/25 disabled:opacity-50"
      >
        <AlertTriangle className="h-4 w-4" />
        {props.busyMode === "tamper"
          ? "Simulating Memo Mutation..."
          : "2. Tamper Test (Mutate Memo 1 Char)"}
      </button>
    </div>
  );
}

function FormHeaderRow({ onLoadSampleQr }: { onLoadSampleQr: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <QrCode className="h-4 w-4 text-sky-400" />
        <h2 className="text-sm font-semibold text-white">
          PH QRPh / GCash Cash-Out (Gaian v2 · Stellar Chain 148)
        </h2>
      </div>
      <button
        type="button"
        onClick={onLoadSampleQr}
        className="inline-flex items-center gap-1.5 rounded-md border border-sky-500/40 bg-sky-500/15 px-2.5 py-1 text-[11px] font-medium text-sky-200 hover:bg-sky-500/25"
      >
        <Sparkles className="h-3 w-3" /> Load Sample PH QRPh (GCash)
      </button>
    </div>
  );
}

export function QrCashoutForm(props: QrCashoutFormProps) {
  return (
    <div className="space-y-4 rounded-xl border border-zinc-800/90 bg-[#111114] p-5">
      <FormHeaderRow onLoadSampleQr={props.onLoadSampleQr} />
      <LiveFxBanner
        liveRate={props.liveRate}
        usdcAmount={props.usdcAmount}
        loadingRate={props.loadingRate}
      />
      <textarea
        rows={3}
        value={props.qrString}
        onChange={(e) => props.onChangeQr(e.target.value)}
        className="w-full rounded-lg border border-zinc-800 bg-zinc-950 p-2.5 font-mono text-xs text-zinc-200 focus:border-emerald-500/50 focus:outline-none"
        placeholder="Paste PH QRPh / GCash EMVCo QR string..."
      />
      <AmountSelectorRow usdcAmount={props.usdcAmount} onChangeAmount={props.onChangeAmount} />
      <CashoutActionButtons
        busyMode={props.busyMode}
        onRunVerify={props.onRunVerify}
        onRunTamperTest={props.onRunTamperTest}
      />
      {props.error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
          {props.error}
        </div>
      )}
    </div>
  );
}
