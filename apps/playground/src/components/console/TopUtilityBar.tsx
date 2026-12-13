"use client";

import { ArrowLeft, RefreshCw, ShieldCheck } from "lucide-react";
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
  if (tone === "emerald") return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (tone === "amber") return "border-amber-200 bg-amber-50 text-amber-700";
  return "border-rose-200 bg-rose-50 text-rose-700";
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
    <div className="flex min-w-0 items-center gap-2.5">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-neutral-200 bg-[#FAFAFA] px-3 py-1 text-xs font-medium text-[#52525B] transition hover:border-neutral-300 hover:bg-white hover:text-[#0A0A0A]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Back to Overview</span>
        <span className="sm:hidden">Home</span>
      </Link>
      <span className="h-4 w-px bg-neutral-200" />
      <Link href="/" className="shrink-0 focus:outline-none">
        <TingiLogo compact />
      </Link>
      <span className="hidden whitespace-nowrap rounded-full border border-[#FA5D19]/25 bg-[#FFF3ED] px-2.5 py-0.5 text-[11px] font-medium text-[#C2410C] 2xl:inline-flex 2xl:items-center 2xl:gap-1.5">
        <span className="h-1.5 w-1.5 rounded-full bg-[#FA5D19]" />
        ReceiptAI · Manila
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
      <span className="whitespace-nowrap text-[11px] font-medium text-[#52525B]">
        {props.label}:
      </span>
      <span
        className={`whitespace-nowrap font-mono text-xs font-semibold tabular-nums ${
          props.highlight ? "text-emerald-600" : "text-[#0A0A0A]"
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
    <div className="hidden items-center gap-3 rounded-full border border-neutral-200 bg-[#FAFAFA] px-3.5 py-1.5 lg:flex">
      <BalanceSlot
        label="Your API Earnings"
        balance={v.sellerUsdc}
        deltaKey={`s-${v.deltaId}`}
        deltaLabel={v.sellerLabel}
        deltaTone={v.sellerTone}
        highlight
      />
      <span className="h-3.5 w-px bg-neutral-300" />
      <BalanceSlot
        label="Caller Balance"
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
        className="ml-0.5 rounded-full p-0.5 text-neutral-400 transition hover:bg-white hover:text-[#0A0A0A] disabled:opacity-50"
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
        className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
          cavosConnected
            ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
            : "border-neutral-200 bg-white text-[#0A0A0A] hover:border-neutral-300 hover:bg-[#FAFAFA]"
        }`}
      >
        {cavosConnected && <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />}
        <span>{cavosConnected ? "Cavos Active" : "Connect Cavos"}</span>
      </button>
      <button
        type="button"
        onClick={props.onOpenWalletDetails}
        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#0A0A0A] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-neutral-800"
      >
        <ShieldCheck className="h-3.5 w-3.5 text-[#FA5D19]" />
        <span className="hidden sm:inline">Wallet &amp; Judge Proof</span>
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
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-100 bg-[#FAFAFA] px-4 py-2 lg:hidden">
      <BalanceSlot
        label="API Earnings"
        balance={v.sellerUsdc}
        deltaKey={`ms-${v.deltaId}`}
        deltaLabel={v.sellerLabel}
        deltaTone={v.sellerTone}
        highlight
      />
      <BalanceSlot
        label="Caller"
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
    <header className="sticky top-0 z-30 border-b border-neutral-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1360px] items-center justify-between gap-3 px-4 sm:px-6">
        <BrandAndOverviewLink />
        <div className="flex items-center gap-2">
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
