"use client";

import { Check, Copy, ExternalLink } from "lucide-react";
import type { WalletAccountInfo } from "./types";

function truncateAddress(addr: string): string {
  return addr.length <= 16 ? addr : `${addr.slice(0, 8)}...${addr.slice(-6)}`;
}

function formatAmount(raw: string | null | undefined, digits = 2): string {
  if (raw === null || raw === undefined) return "—";
  const n = Number(raw);
  return Number.isFinite(n)
    ? n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })
    : raw;
}

function AccountAddressRow({
  account,
  copied,
  onCopy,
}: {
  account: WalletAccountInfo;
  copied: boolean;
  onCopy: (addr: string) => void;
}) {
  return (
    <div className="mt-1.5 flex items-center gap-2 font-mono text-xs text-slate-600">
      <span title={account.address}>{truncateAddress(account.address)}</span>
      <button
        type="button"
        onClick={() => onCopy(account.address)}
        className="text-slate-400 transition hover:text-slate-700"
        title="Copy Stellar address"
      >
        {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
      </button>
      <a
        href={account.explorerUrl}
        target="_blank"
        rel="noreferrer"
        className="text-slate-400 transition hover:text-[#FA5D19]"
        title="View on Stellar Expert"
      >
        <ExternalLink className="h-4 w-4" />
      </a>
    </div>
  );
}

export interface WalletAccountCardProps {
  title: string;
  badgeLabel: string;
  emptyWarning: string;
  account: WalletAccountInfo | null;
  copiedAddr: string | null;
  onCopy: (addr: string) => void;
}

function AccountBadges({
  account,
  badgeLabel,
}: {
  account: WalletAccountInfo | null;
  badgeLabel: string;
}) {
  return (
    <>
      {account?.hasUsdcTrustline && (
        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
          {badgeLabel}
        </span>
      )}
      {account && !account.funded && (
        <span className="rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-medium text-sky-700">
          0 XLM Undeployed
        </span>
      )}
    </>
  );
}

export function WalletAccountCard(props: WalletAccountCardProps) {
  const { account } = props;
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-700">{props.title}</span>
            <AccountBadges account={account} badgeLabel={props.badgeLabel} />
          </div>
          {account ? (
            <AccountAddressRow
              account={account}
              copied={props.copiedAddr === account.address}
              onCopy={props.onCopy}
            />
          ) : (
            <p className="mt-1.5 text-xs text-amber-800">{props.emptyWarning}</p>
          )}
        </div>
        <div className="shrink-0 text-right font-mono tabular-nums">
          <div className="text-sm font-semibold text-slate-900">
            {formatAmount(account?.usdcBalance, 4)}{" "}
            <span className="text-xs font-medium text-slate-500">USDC</span>
          </div>
          <div className="mt-0.5 text-xs text-slate-500">
            {formatAmount(account?.xlmBalance, 2)} XLM
          </div>
        </div>
      </div>
    </div>
  );
}
