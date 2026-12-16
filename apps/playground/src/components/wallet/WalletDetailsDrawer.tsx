"use client";

import { ExternalLink, RefreshCw, ShieldCheck, X } from "lucide-react";
import { useCallback, useState } from "react";
import type {
  CavosBridgeState,
  CavosProofResult,
  SignerMode,
  WalletAccountInfo,
  WalletStatusResponse,
} from "./types";
import type { FreighterWalletState } from "./useFreighterWallet";
import { WalletAccountCard } from "./WalletAccountCard";
import { WalletSignerControls } from "./WalletSignerControls";

export interface WalletDetailsDrawerProps {
  open: boolean;
  onClose: () => void;
  status: WalletStatusResponse | null;
  loading: boolean;
  mode: SignerMode;
  onSelectMode: (mode: SignerMode) => void;
  cavos: CavosBridgeState;
  freighter: FreighterWalletState;
  externalAccount: WalletAccountInfo | null;
  busyAction: string | null;
  actionNote: string | null;
  actionError: string | null;
  proof: CavosProofResult | null;
  onRefreshAll: () => void;
  onFundFriendbot: (address: string) => void;
  onActivateCavos: () => void;
  onAddCavosUsdc: () => void;
  onSignCavosProof: () => void;
}

function resolveCallerMeta(
  mode: SignerMode,
  sandboxBuyer: WalletAccountInfo | null,
  externalAccount: WalletAccountInfo | null
) {
  if (mode === "cavos") {
    return {
      title: "Caller Account (Cavos Embedded)",
      badgeLabel: "USDC Trustline",
      emptyWarning: "Sign in with Cavos above to derive a 0-XLM Stellar G... wallet.",
      account: externalAccount,
    };
  }
  if (mode === "freighter") {
    return {
      title: "Caller Account (Varial / Freighter)",
      badgeLabel: "USDC Trustline",
      emptyWarning: "Connect Varial (formerly Freighter) extension above to inspect balances.",
      account: externalAccount,
    };
  }
  return {
    title: "Buyer Account (Sandbox)",
    badgeLabel: "USDC Trustline",
    emptyWarning: "DEMO_CLIENT_SECRET is not configured on the server.",
    account: sandboxBuyer,
  };
}

function FacilitatorDiagnosticsCard({ status }: { status: WalletStatusResponse | null }) {
  const configured = Boolean(status?.facilitatorConfigured);
  const sac = status?.usdcSac ?? "";
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
          <ShieldCheck className="h-4 w-4 text-slate-500" />
          OpenZeppelin Channels x402 Facilitator
        </span>
        <span
          className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
            configured
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-amber-200 bg-amber-50 text-amber-800"
          }`}
        >
          {configured ? "0 XLM Gas Active" : "Key Needed"}
        </span>
      </div>
      <div className="mt-2.5 space-y-1 font-mono text-[11px] text-slate-500">
        <div className="flex justify-between gap-2">
          <span>Network</span>
          <span className="text-slate-700">{status?.network ?? "stellar:testnet"}</span>
        </div>
        {sac && (
          <div className="flex justify-between gap-2">
            <span>USDC SAC</span>
            <span className="truncate text-slate-700" title={sac}>
              {sac.slice(0, 8)}...{sac.slice(-6)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

function DrawerHeader({
  loading,
  onRefreshAll,
  onClose,
}: {
  loading: boolean;
  onRefreshAll: () => void;
  onClose: () => void;
}) {
  return (
    <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
      <div>
        <h2 className="text-sm font-semibold text-slate-900">Wallet &amp; Ledger Diagnostics</h2>
        <p className="text-xs text-slate-500">Stellar Testnet accounts, signers, and facilitator</p>
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onRefreshAll}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          aria-label="Close wallet details"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function SlaRegistryLinks({
  explorerUrl,
  labUrl,
}: {
  explorerUrl?: string | null;
  labUrl?: string | null;
}) {
  return (
    <div className="flex items-center gap-2.5">
      {explorerUrl && (
        <a
          href={explorerUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-sans text-[11px] font-semibold text-emerald-700 hover:underline"
        >
          Stellar Expert
          <ExternalLink className="h-3 w-3" />
        </a>
      )}
      {labUrl && (
        <a
          href={labUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-sans text-[11px] font-semibold text-[#FA5D19] hover:underline"
        >
          Stellar Lab
          <ExternalLink className="h-3 w-3" />
        </a>
      )}
    </div>
  );
}

function SlaRegistryDiagnosticsCard({ status }: { status: WalletStatusResponse | null }) {
  const contractId = status?.slaRegistryContractId;
  if (!contractId) return null;
  return (
    <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3.5 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          TingiSlaRegistry (Soroban Rust)
        </span>
        <span className="rounded-full border border-emerald-200 bg-white px-2 py-0.5 font-mono text-[10px] font-medium text-emerald-700">
          v1.1.0 Live
        </span>
      </div>
      <div className="mt-2 flex items-center justify-between gap-2 font-mono text-[11px] text-slate-600">
        <span title={contractId}>
          {contractId.slice(0, 8)}...{contractId.slice(-6)}
        </span>
        <SlaRegistryLinks
          explorerUrl={status.slaRegistryExplorerUrl}
          labUrl={status.slaRegistryLabUrl}
        />
      </div>
    </div>
  );
}

function DrawerInfrastructureSection({ status }: { status: WalletStatusResponse | null }) {
  return (
    <section className="space-y-2.5">
      <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
        Settlement Infrastructure &amp; Judge Proof
      </h3>
      <SlaRegistryDiagnosticsCard status={status} />
      <FacilitatorDiagnosticsCard status={status} />
      <a
        href="https://faucet.circle.com/"
        target="_blank"
        rel="noreferrer"
        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
      >
        Circle Testnet USDC Faucet
        <ExternalLink className="h-4 w-4 text-slate-400" />
      </a>
    </section>
  );
}

function DrawerBodyContent(
  props: WalletDetailsDrawerProps & {
    copiedAddr: string | null;
    onCopy: (addr: string) => void;
  }
) {
  const caller = resolveCallerMeta(props.mode, props.status?.buyer ?? null, props.externalAccount);
  return (
    <div className="flex-1 space-y-5 overflow-y-auto p-5">
      <section className="space-y-2.5">
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Active Signer
        </h3>
        <WalletSignerControls {...props} />
      </section>
      <section className="space-y-2.5">
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          On-Chain Accounts
        </h3>
        <WalletAccountCard {...caller} copiedAddr={props.copiedAddr} onCopy={props.onCopy} />
        <WalletAccountCard
          title="Seller Account (API Provider)"
          badgeLabel="USDC Ready"
          emptyWarning="TINGI402_PAY_TO is not configured on the server."
          account={props.status?.seller ?? null}
          copiedAddr={props.copiedAddr}
          onCopy={props.onCopy}
        />
      </section>
      <DrawerInfrastructureSection status={props.status} />
    </div>
  );
}

export function WalletDetailsDrawer(props: WalletDetailsDrawerProps) {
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

  if (!props.open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Close overlay"
        onClick={props.onClose}
        className="fixed inset-0 bg-slate-900/20 backdrop-blur-[1px]"
      />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-xl">
        <DrawerHeader
          loading={props.loading}
          onRefreshAll={props.onRefreshAll}
          onClose={props.onClose}
        />
        <DrawerBodyContent {...props} copiedAddr={copiedAddr} onCopy={onCopy} />
      </aside>
    </div>
  );
}
