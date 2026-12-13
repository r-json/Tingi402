"use client";

import { ArrowLeft, RefreshCw, Wallet } from "lucide-react";
import Link from "next/link";
import { TingiLogo } from "../brand/TingiLogo";
import type { CavosBridgeState, LedgerDeltaEvent, WalletStatusResponse } from "../wallet/types";

interface TopUtilityBarProps {
  status: WalletStatusResponse | null;
  loading: boolean;
  delta: LedgerDeltaEvent | null;
  cavos: CavosBridgeState;
  onRefresh: () => void;
  onConnectCavos: () => void;
  onOpenWalletDetails: () => void;
}

function formatUsdc(raw: string | null | undefined): string {
  if (!raw) return "—";
  const num = Number(raw);
  return Number.isFinite(num)
    ? num.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : raw;
}

function deltaToneClass(tone?: "emerald" | "amber" | "slate"): string {
  if (tone === "emerald") return "border-emerald-200 bg-[#ECFDF5] text-[#059669]";
  if (tone === "amber") return "border-amber-200 bg-[#FFFBEB] text-[#D97706]";
  return "border-rose-200 bg-[#FFF1F2] text-[#E11D48]";
}

function BrandSection() {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Link href="/" className="shrink-0 focus:outline-none">
        <TingiLogo compact />
      </Link>
      <span className="hidden h-4 w-px bg-slate-200 sm:block" />
      <Link
        href="/"
        className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-slate-900/[0.08] bg-[#F5F7FA] px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:border-slate-300 hover:bg-white hover:text-slate-950"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Overview</span>
      </Link>
      <span className="hidden whitespace-nowrap rounded-full border border-blue-200/80 bg-[#EFF6FF] px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wide text-[#1D4ED8] xl:inline-flex xl:items-center xl:gap-1.5">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        TESTNET SANDBOX
      </span>
    </div>
  );
}

function LedgerBalanceItem(props: {
  label: string;
  balance: string | null | undefined;
  deltaKey: string;
  deltaLabel?: string;
  deltaTone?: "emerald" | "amber" | "slate";
}) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-[11px] font-medium text-slate-500">{props.label}</span>
      <span className="whitespace-nowrap font-mono text-xs font-semibold tabular-nums text-slate-950">
        {formatUsdc(props.balance)} USDC
      </span>
      {props.deltaLabel && (
        <span
          key={props.deltaKey}
          className={`animate-ledger-delta whitespace-nowrap rounded-full border px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${deltaToneClass(props.deltaTone)}`}
        >
          {props.deltaLabel}
        </span>
      )}
    </div>
  );
}

function extractLedgerSummary(status: WalletStatusResponse | null, delta: LedgerDeltaEvent | null) {
  return {
    buyerUsdc: status ? status.buyer?.usdcBalance : null,
    sellerUsdc: status ? status.seller?.usdcBalance : null,
    deltaId: delta ? delta.id : 0,
    buyerLabel: delta ? delta.buyerLabel : undefined,
    buyerTone: delta ? delta.buyerTone : undefined,
    sellerLabel: delta ? delta.sellerLabel : undefined,
    sellerTone: delta ? delta.sellerTone : undefined,
  };
}

function LiveLedgerStrip(props: {
  status: WalletStatusResponse | null;
  loading: boolean;
  delta: LedgerDeltaEvent | null;
  onRefresh: () => void;
}) {
  const s = extractLedgerSummary(props.status, props.delta);
  return (
    <div className="hidden items-center gap-3 rounded-full border border-slate-900/[0.08] bg-[#F5F7FA] px-3.5 py-1.5 shadow-2xs md:flex">
      <LedgerBalanceItem
        label="Buyer"
        balance={s.buyerUsdc}
        deltaKey={`b-${s.deltaId}`}
        deltaLabel={s.buyerLabel}
        deltaTone={s.buyerTone}
      />
      <span className="h-3.5 w-px bg-slate-300/80" />
      <LedgerBalanceItem
        label="Seller"
        balance={s.sellerUsdc}
        deltaKey={`s-${s.deltaId}`}
        deltaLabel={s.sellerLabel}
        deltaTone={s.sellerTone}
      />
      <button
        type="button"
        onClick={props.onRefresh}
        disabled={props.loading}
        title="Refresh Testnet balances"
        className="ml-0.5 rounded-full p-0.5 text-slate-400 transition hover:bg-white hover:text-slate-800 disabled:opacity-50"
      >
        <RefreshCw className={`h-3.5 w-3.5 ${props.loading ? "animate-spin" : ""}`} />
      </button>
    </div>
  );
}

function UtilityActions({
  cavos,
  onConnectCavos,
  onOpenWalletDetails,
}: {
  cavos: CavosBridgeState;
  onConnectCavos: () => void;
  onOpenWalletDetails: () => void;
}) {
  const cavosConnected = cavos.isAuthenticated && Boolean(cavos.address);
  return (
    <div className="flex shrink-0 items-center gap-2">
      <button
        type="button"
        onClick={onConnectCavos}
        className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
          cavosConnected
            ? "border-emerald-200 bg-[#ECFDF5] text-[#059669] hover:bg-emerald-100"
            : "border-slate-900/[0.09] bg-white text-slate-800 shadow-2xs hover:border-slate-300 hover:bg-slate-50"
        }`}
      >
        {cavosConnected && <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />}
        <span>{cavosConnected ? "Cavos Connected" : "Connect Cavos"}</span>
      </button>
      <button
        type="button"
        onClick={onOpenWalletDetails}
        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-900/[0.09] bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50"
      >
        <Wallet className="h-4 w-4 text-[#2563EB]" />
        <span className="hidden sm:inline">Wallet Details</span>
      </button>
    </div>
  );
}

export function TopUtilityBar(props: TopUtilityBarProps) {
  return (
    <header className="sticky top-0 z-30 h-14 border-b border-slate-900/[0.08] bg-white/90 backdrop-blur-md">
      <div className="flex h-full items-center justify-between gap-4 px-4 sm:px-6">
        <BrandSection />
        <div className="flex items-center gap-3">
          <LiveLedgerStrip
            status={props.status}
            loading={props.loading}
            delta={props.delta}
            onRefresh={props.onRefresh}
          />
          <UtilityActions
            cavos={props.cavos}
            onConnectCavos={props.onConnectCavos}
            onOpenWalletDetails={props.onOpenWalletDetails}
          />
        </div>
      </div>
    </header>
  );
}
