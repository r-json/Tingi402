"use client";

import { Check, Copy, ExternalLink } from "lucide-react";
import type { WalletAccountInfo } from "./types";

function truncateAddress(addr: string): string {
  return addr.length <= 14 ? addr : `${addr.slice(0, 6)}...${addr.slice(-6)}`;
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
    <div className="mt-1 flex items-center gap-1.5 font-mono text-xs text-zinc-300">
      <span>{truncateAddress(account.address)}</span>
      <button
        type="button"
        onClick={() => onCopy(account.address)}
        className="text-zinc-500 hover:text-zinc-200"
        title="Copy Address"
      >
        {copied ? (
          <Check className="h-3.5 w-3.5 text-emerald-400" />
        ) : (
          <Copy className="h-3.5 w-3.5" />
        )}
      </button>
      <a
        href={account.explorerUrl}
        target="_blank"
        rel="noreferrer"
        className="text-zinc-500 hover:text-emerald-400"
        title="View on Stellar Expert"
      >
        <ExternalLink className="h-3.5 w-3.5" />
      </a>
    </div>
  );
}

export interface WalletAccountCardProps {
  title: string;
  badgeLabel: string;
  emptyWarning: string;
  accentClass: string;
  account: WalletAccountInfo | null;
  copiedAddr: string | null;
  onCopy: (addr: string) => void;
}

export function WalletAccountCard(props: WalletAccountCardProps) {
  const { account } = props;
  return (
    <div className="flex items-center justify-between rounded-lg border border-zinc-800/80 bg-zinc-950/70 px-3.5 py-2.5">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            {props.title}
          </span>
          {account?.hasUsdcTrustline && (
            <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
              {props.badgeLabel}
            </span>
          )}
          {account && !account.funded && (
            <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-medium text-sky-300">
              0 XLM (Undeployed)
            </span>
          )}
        </div>
        {account ? (
          <AccountAddressRow
            account={account}
            copied={props.copiedAddr === account.address}
            onCopy={props.onCopy}
          />
        ) : (
          <p className="mt-1 text-xs text-amber-400">{props.emptyWarning}</p>
        )}
      </div>
      <div className="text-right font-mono">
        <div className={`text-sm font-semibold ${props.accentClass}`}>
          {formatAmount(account?.usdcBalance, 4)}{" "}
          <span className="text-xs font-normal text-emerald-400">USDC</span>
        </div>
        <div className="text-[11px] text-zinc-400">{formatAmount(account?.xlmBalance, 2)} XLM</div>
      </div>
    </div>
  );
}
