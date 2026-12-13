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

function formatUsdAmount(raw: string | null | undefined): string {
  if (!raw) return "—";
  const num = Number(raw);
  return Number.isFinite(num)
    ? `$${num.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : raw;
}

function deltaToneClass(tone?: "emerald" | "amber" | "slate"): string {
  if (tone === "emerald") return "border-emerald-200 bg-[#ECFDF5] text-[#059669]";
  if (tone === "amber") return "border-amber-200 bg-[#FFFBEB] text-[#D97706]";
  return "border-rose-200 bg-[#FFF1F2] text-[#E11D48]";
}

function extractLedgerView(status: WalletStatusResponse | null, delta: LedgerDeltaEvent | null) {
  return {
    sellerUsdc: status ? status.seller?.usdcBalance : null,
    buyerUsdc: status ? status.buyer?.usdcBalance : null,
    deltaId: delta ? delta.id : 0,
    sellerLabel: delta ? delta.sellerLabel : undefined,
    sellerTone: delta ? delta.sellerTone : undefined,
    buyerLabel: delta ? delta.buyerLabel : undefined,
    buyerTone: delta ? delta.buyerTone : undefined,
  };
}

function BrandAndOverviewLink() {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Link href="/" className="shrink-0 focus:outline-none">
        <TingiLogo compact />
      </Link>
      <span className="hidden h-4 w-px bg-slate-200 sm:block" />
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-900/[0.08] bg-[#F8FAFC] px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:border-slate-300 hover:bg-white hover:text-slate-950"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to Overview</span>
      </Link>
      <span className="hidden whitespace-nowrap rounded-full border border-emerald-200/90 bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-medium text-[#059669] xl:inline-flex xl:items-center xl:gap-1.5">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        Demo: ReceiptAI · Manila
      </span>
    </div>
  );
}

function BalanceSlot(props: {
  label: string;
  balance: string | null | undefined;
  deltaKey: string;
  deltaLabel?: string;
  deltaTone?: "emerald" | "amber" | "slate";
  highlight?: boolean;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-[11px] font-medium text-slate-500">{props.label}:</span>
      <span
        className={`whitespace-nowrap font-mono text-xs font-semibold tabular-nums ${
          props.highlight ? "text-[#059669]" : "text-slate-900"
        }`}
      >
        {formatUsdAmount(props.balance)} USDC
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

function EarningsLedgerPill(props: {
  status: WalletStatusResponse | null;
  loading: boolean;
  delta: LedgerDeltaEvent | null;
  onRefresh: () => void;
}) {
  const v = extractLedgerView(props.status, props.delta);
  return (
    <div className="hidden items-center gap-3 rounded-full border border-slate-900/[0.08] bg-[#F8FAFC] px-3.5 py-1.5 shadow-2xs md:flex">
      <BalanceSlot
        label="Your Earnings"
        balance={v.sellerUsdc}
        deltaKey={`s-${v.deltaId}`}
        deltaLabel={v.sellerLabel}
        deltaTone={v.sellerTone}
        highlight
      />
      <span className="h-3.5 w-px bg-slate-300/80" />
      <BalanceSlot
        label="Customer Wallet"
        balance={v.buyerUsdc}
        deltaKey={`b-${v.deltaId}`}
        deltaLabel={v.buyerLabel}
        deltaTone={v.buyerTone}
      />
      <button
        type="button"
        onClick={props.onRefresh}
        disabled={props.loading}
        title="Refresh live balances"
        className="ml-0.5 rounded-full p-0.5 text-slate-400 transition hover:bg-white hover:text-slate-800 disabled:opacity-50"
      >
        <RefreshCw className={`h-3.5 w-3.5 ${props.loading ? "animate-spin" : ""}`} />
      </button>
    </div>
  );
}

function WalletActionButtons(props: {
  cavos: CavosBridgeState;
  onConnectCavos: () => void;
  onOpenWalletDetails: () => void;
}) {
  const cavosConnected = props.cavos.isAuthenticated && Boolean(props.cavos.address);
  return (
    <div className="flex shrink-0 items-center gap-2">
      <button
        type="button"
        onClick={props.onConnectCavos}
        className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
          cavosConnected
            ? "border-emerald-200 bg-[#ECFDF5] text-[#059669] hover:bg-emerald-100"
            : "border-slate-900/[0.09] bg-white text-slate-700 shadow-2xs hover:border-slate-300 hover:bg-slate-50"
        }`}
      >
        {cavosConnected && <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />}
        <span>{cavosConnected ? "Cavos Connected" : "Connect Cavos"}</span>
      </button>
      <button
        type="button"
        onClick={props.onOpenWalletDetails}
        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-900/[0.09] bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50"
      >
        <Wallet className="h-3.5 w-3.5 text-[#2563EB]" />
        <span className="hidden sm:inline">Wallet Details</span>
      </button>
    </div>
  );
}

function MobileEarningsStrip(props: {
  status: WalletStatusResponse | null;
  delta: LedgerDeltaEvent | null;
}) {
  const v = extractLedgerView(props.status, props.delta);
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-[#F8FAFC] px-4 py-1.5 md:hidden">
      <BalanceSlot
        label="Your Earnings"
        balance={v.sellerUsdc}
        deltaKey={`ms-${v.deltaId}`}
        deltaLabel={v.sellerLabel}
        deltaTone={v.sellerTone}
        highlight
      />
      <BalanceSlot
        label="Customer"
        balance={v.buyerUsdc}
        deltaKey={`mb-${v.deltaId}`}
        deltaLabel={v.buyerLabel}
        deltaTone={v.buyerTone}
      />
    </div>
  );
}

export function TopUtilityBar(props: TopUtilityBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-900/[0.08] bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <BrandAndOverviewLink />
        <div className="flex items-center gap-2.5">
          <EarningsLedgerPill
            status={props.status}
            loading={props.loading}
            delta={props.delta}
            onRefresh={props.onRefresh}
          />
          <WalletActionButtons
            cavos={props.cavos}
            onConnectCavos={props.onConnectCavos}
            onOpenWalletDetails={props.onOpenWalletDetails}
          />
        </div>
      </div>
      <MobileEarningsStrip status={props.status} delta={props.delta} />
    </header>
  );
}
