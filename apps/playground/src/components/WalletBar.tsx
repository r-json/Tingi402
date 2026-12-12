"use client";

import { ExternalLink, RefreshCw, ShieldCheck, Wallet } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useCavosBridge } from "./wallet/CavosRootProvider";
import type { SignerMode, WalletAccountInfo, WalletStatusResponse } from "./wallet/types";
import { useFreighterWallet } from "./wallet/useFreighterWallet";
import { useWalletBarActions } from "./wallet/useWalletBarActions";
import { WalletAccountCard } from "./wallet/WalletAccountCard";
import { WalletSignerControls } from "./wallet/WalletSignerControls";

export type { WalletAccountInfo, WalletStatusResponse };

interface WalletBarProps {
  status: WalletStatusResponse | null;
  loading: boolean;
  onRefresh: () => void;
}

function activeSignerLabel(mode: SignerMode, cavosReady: boolean): string {
  if (mode === "cavos") return cavosReady ? "Cavos Embedded (0 XLM)" : "Cavos (Sign In)";
  if (mode === "freighter") return "Freighter Extension";
  return "Testnet Sandbox (1-Click)";
}

function NetworkStatusBadges({
  status,
  signerLabel,
}: {
  status: WalletStatusResponse | null;
  signerLabel: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
        <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
        <span>{status?.network ?? "stellar:testnet"}</span>
      </div>
      <div className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900/80 px-3 py-1 text-xs text-zinc-300">
        <ShieldCheck className="h-3.5 w-3.5 text-sky-400" />
        <span>
          Facilitator:{" "}
          <strong className="font-medium text-zinc-100">
            {status?.facilitatorConfigured ? "OpenZeppelin (0 XLM Gas)" : "Key Needed"}
          </strong>
        </span>
      </div>
      <div className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 text-xs text-violet-200">
        <Wallet className="h-3.5 w-3.5 text-violet-400" />
        <span>Signer: {signerLabel}</span>
      </div>
    </div>
  );
}

function WalletHeaderActions({ loading, onRefresh }: { loading: boolean; onRefresh: () => void }) {
  return (
    <div className="flex items-center gap-2">
      <a
        href="https://faucet.circle.com/"
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-white"
      >
        Circle USDC Faucet
        <ExternalLink className="h-3 w-3" />
      </a>
      <button
        type="button"
        onClick={onRefresh}
        disabled={loading}
        className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-800 disabled:opacity-50"
      >
        <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
        Refresh
      </button>
    </div>
  );
}

function useExternalAccountSummary(address: string | null) {
  const [account, setAccount] = useState<WalletAccountInfo | null>(null);
  const refreshExternal = useCallback(async () => {
    if (!address) {
      setAccount(null);
      return;
    }
    const res = await fetch(`/api/wallet/account?address=${encodeURIComponent(address)}`, {
      cache: "no-store",
    }).catch(() => null);
    if (!res?.ok) return;
    const data = (await res.json()) as { ok?: boolean; account?: WalletAccountInfo };
    if (data.ok && data.account) setAccount(data.account);
  }, [address]);

  useEffect(() => {
    void refreshExternal();
  }, [refreshExternal]);

  return { account, setAccount, refreshExternal };
}

function useCopyAddress() {
  const [copiedAddr, setCopiedAddr] = useState<string | null>(null);
  const onCopy = useCallback(async (addr: string) => {
    try {
      await navigator.clipboard.writeText(addr);
      setCopiedAddr(addr);
      setTimeout(() => setCopiedAddr(null), 1500);
    } catch {
      // Clipboard unavailable
    }
  }, []);
  return { copiedAddr, onCopy };
}

function resolveCallerCardProps(params: {
  mode: SignerMode;
  sandboxBuyer: WalletAccountInfo | null;
  externalAccount: WalletAccountInfo | null;
}) {
  if (params.mode === "cavos") {
    return {
      title: "Caller Wallet (Cavos G...)",
      badgeLabel: "USDC Trustline",
      emptyWarning: "Sign in with Cavos above to derive a 0-XLM Stellar G... wallet",
      account: params.externalAccount,
    };
  }
  if (params.mode === "freighter") {
    return {
      title: "Caller Wallet (Freighter)",
      badgeLabel: "USDC Trustline",
      emptyWarning: "Connect Freighter extension above to inspect Testnet balances",
      account: params.externalAccount,
    };
  }
  return {
    title: "Caller Wallet (Sandbox)",
    badgeLabel: "USDC Trustline",
    emptyWarning: "DEMO_CLIENT_SECRET not configured",
    account: params.sandboxBuyer,
  };
}

function WalletAccountGrid(props: {
  callerCard: ReturnType<typeof resolveCallerCardProps>;
  seller: WalletAccountInfo | null;
  copiedAddr: string | null;
  onCopy: (addr: string) => void;
}) {
  return (
    <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
      <WalletAccountCard
        {...props.callerCard}
        accentClass="text-white"
        copiedAddr={props.copiedAddr}
        onCopy={props.onCopy}
      />
      <WalletAccountCard
        title="API Provider Revenue (payTo)"
        badgeLabel="USDC Ready"
        emptyWarning="TINGI402_PAY_TO not configured"
        accentClass="text-emerald-300"
        account={props.seller}
        copiedAddr={props.copiedAddr}
        onCopy={props.onCopy}
      />
    </div>
  );
}

function useWalletBarModel(status: WalletStatusResponse | null, onRefresh: () => void) {
  const cavos = useCavosBridge();
  const freighter = useFreighterWallet();
  const [mode, setMode] = useState<SignerMode>("sandbox");
  useEffect(() => {
    if (cavos.isAuthenticated && cavos.address) setMode("cavos");
  }, [cavos.address, cavos.isAuthenticated]);

  const externalAddr =
    mode === "cavos" ? cavos.address : mode === "freighter" ? freighter.address : null;
  const external = useExternalAccountSummary(externalAddr);
  const refreshAll = useCallback(() => {
    onRefresh();
    void external.refreshExternal();
  }, [external, onRefresh]);
  const actions = useWalletBarActions({ cavos, setExternal: external.setAccount, refreshAll });
  const callerCard = resolveCallerCardProps({
    mode,
    sandboxBuyer: status?.buyer ?? null,
    externalAccount: external.account,
  });
  return { cavos, freighter, mode, setMode, refreshAll, actions, callerCard };
}

export function WalletBar({ status, loading, onRefresh }: WalletBarProps) {
  const { copiedAddr, onCopy } = useCopyAddress();
  const m = useWalletBarModel(status, onRefresh);

  return (
    <div className="rounded-xl border border-zinc-800/90 bg-[#111114] p-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <NetworkStatusBadges
          status={status}
          signerLabel={activeSignerLabel(m.mode, m.cavos.isAuthenticated)}
        />
        <WalletHeaderActions loading={loading} onRefresh={m.refreshAll} />
      </div>
      <WalletSignerControls
        mode={m.mode}
        onSelectMode={m.setMode}
        cavos={m.cavos}
        freighter={m.freighter}
        {...m.actions}
      />
      <WalletAccountGrid
        callerCard={m.callerCard}
        seller={status?.seller ?? null}
        copiedAddr={copiedAddr}
        onCopy={onCopy}
      />
    </div>
  );
}
