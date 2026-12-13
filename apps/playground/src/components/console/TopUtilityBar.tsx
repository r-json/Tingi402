"use client";

import { RefreshCw, Wallet } from "lucide-react";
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
  if (tone === "emerald") return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (tone === "amber") return "border-amber-200 bg-amber-50 text-amber-800";
  return "border-slate-200 bg-slate-100 text-slate-700";
}

function BrandSection() {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-slate-900 font-mono text-xs font-semibold text-white">
        402
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold tracking-tight text-slate-900">Tingi402</span>
          <span className="rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-medium tracking-wide text-slate-600">
            TESTNET SANDBOX
          </span>
        </div>
        <p className="hidden truncate text-[11px] text-slate-500 xl:block">
          Pay-per-call API billing &amp; SLA escrow on Stellar
        </p>
      </div>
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
      <span className="text-slate-500">{props.label}</span>
      <span className="font-mono font-semibold tabular-nums text-slate-900">
        {formatUsdc(props.balance)} USDC
      </span>
      {props.deltaLabel && (
        <span
          key={props.deltaKey}
          className={`animate-ledger-delta rounded-full border px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${deltaToneClass(props.deltaTone)}`}
        >
          {props.deltaLabel}
        </span>
      )}
    </div>
  );
}

function extractLedgerSummary(status: WalletStatusResponse | null, delta: LedgerDeltaEvent | null) {
  const buyerUsdc = status ? status.buyer?.usdcBalance : null;
  const sellerUsdc = status ? status.seller?.usdcBalance : null;
  const deltaId = delta ? delta.id : 0;
  return {
    buyerUsdc,
    sellerUsdc,
    deltaId,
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
    <div className="hidden items-center gap-3 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs md:flex">
      <LedgerBalanceItem
        label="Buyer"
        balance={s.buyerUsdc}
        deltaKey={`b-${s.deltaId}`}
        deltaLabel={s.buyerLabel}
        deltaTone={s.buyerTone}
      />
      <span className="h-3.5 w-px bg-slate-200" />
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
        className="ml-0.5 rounded-full p-0.5 text-slate-400 transition hover:text-slate-700 disabled:opacity-50"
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
        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
          cavosConnected
            ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
            : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
        }`}
      >
        {cavosConnected && <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />}
        <span>{cavosConnected ? "Cavos Connected" : "Connect Cavos"}</span>
      </button>
      <button
        type="button"
        onClick={onOpenWalletDetails}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
      >
        <Wallet className="h-4 w-4 text-slate-500" />
        <span className="hidden sm:inline">Wallet Details</span>
      </button>
    </div>
  );
}

export function TopUtilityBar(props: TopUtilityBarProps) {
  return (
    <header className="sticky top-0 z-30 h-14 border-b border-slate-200 bg-white">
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
