"use client";

import {
  Droplets,
  ExternalLink,
  KeyRound,
  LogIn,
  LogOut,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import type { ReactNode } from "react";
import type { CavosBridgeState, CavosProofResult, SignerMode } from "./types";
import type { FreighterWalletState } from "./useFreighterWallet";

const SIGNER_OPTIONS: Array<{ id: SignerMode; label: string; hint: string }> = [
  { id: "sandbox", label: "Testnet Sandbox", hint: "1-Click Ready" },
  { id: "cavos", label: "Cavos Embedded", hint: "0 XLM · G..." },
  { id: "freighter", label: "Freighter", hint: "Browser Ext" },
];

export interface WalletSignerControlsProps {
  mode: SignerMode;
  onSelectMode: (mode: SignerMode) => void;
  cavos: CavosBridgeState;
  freighter: FreighterWalletState;
  busyAction: string | null;
  actionNote: string | null;
  actionError: string | null;
  proof: CavosProofResult | null;
  onFundFriendbot: (address: string) => void;
  onActivateCavos: () => void;
  onAddCavosUsdc: () => void;
  onSignCavosProof: () => void;
}

function SmallActionBtn(props: {
  onClick: () => void;
  disabled?: boolean;
  tone?: string;
  children: ReactNode;
}) {
  const tone = props.tone ?? "border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-zinc-600";
  return (
    <button
      type="button"
      onClick={props.onClick}
      disabled={props.disabled}
      className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium disabled:opacity-50 ${tone}`}
    >
      {props.children}
    </button>
  );
}

function CavosSignedInActions(props: WalletSignerControlsProps) {
  const { cavos, busyAction } = props;
  const busy = Boolean(busyAction);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="rounded bg-violet-500/15 px-2 py-1 text-[11px] font-medium text-violet-200">
        {cavos.userEmail || cavos.userProvider || "Cavos G... Active"}
      </span>
      {cavos.isUndeployed && (
        <SmallActionBtn
          onClick={props.onActivateCavos}
          disabled={busy}
          tone="border-emerald-500/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25"
        >
          <Sparkles className="h-3 w-3" />
          {busyAction === "activate" ? "Activating..." : "Activate (0 XLM)"}
        </SmallActionBtn>
      )}
      <SmallActionBtn
        onClick={props.onAddCavosUsdc}
        disabled={busy}
        tone="border-sky-500/40 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25"
      >
        <ShieldCheck className="h-3 w-3" />
        {busyAction === "trustline" ? "Adding..." : "+ USDC Trustline"}
      </SmallActionBtn>
      <SmallActionBtn onClick={() => props.onFundFriendbot(cavos.address!)} disabled={busy}>
        <Droplets className="h-3 w-3 text-sky-400" />
        {busyAction === "faucet" ? "Funding..." : "Friendbot XLM"}
      </SmallActionBtn>
      <SmallActionBtn onClick={props.onSignCavosProof} disabled={busy}>
        <KeyRound className="h-3 w-3 text-emerald-400" />
        {busyAction === "proof" ? "Signing..." : "Sign Proof"}
      </SmallActionBtn>
      <SmallActionBtn onClick={cavos.logout} tone="border-zinc-800 text-zinc-400 hover:text-white">
        <LogOut className="h-3 w-3" /> Sign Out
      </SmallActionBtn>
    </div>
  );
}

function CavosActionStrip(props: WalletSignerControlsProps) {
  const { cavos } = props;
  if (!cavos.enabled) {
    return (
      <span className="text-xs text-amber-300">
        Set NEXT_PUBLIC_CAVOS_APP_ID in .env to enable Google / GitHub / Email login.
      </span>
    );
  }
  if (!cavos.isAuthenticated || !cavos.address) {
    return (
      <button
        type="button"
        onClick={cavos.openModal}
        disabled={cavos.isLoading}
        className="inline-flex items-center gap-1.5 rounded-lg bg-violet-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-violet-400 disabled:opacity-50"
      >
        <LogIn className="h-3.5 w-3.5" />
        {cavos.isLoading ? "Connecting Cavos..." : "Sign in with Cavos (Google / GitHub / Email)"}
      </button>
    );
  }
  return <CavosSignedInActions {...props} />;
}

function FreighterConnectedStrip({
  address,
  busyAction,
  onFundFriendbot,
  onDisconnect,
}: {
  address: string;
  busyAction: string | null;
  onFundFriendbot: (address: string) => void;
  onDisconnect: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <SmallActionBtn onClick={() => onFundFriendbot(address)} disabled={Boolean(busyAction)}>
        <Droplets className="h-3 w-3 text-sky-400" />
        {busyAction === "faucet" ? "Funding..." : "Friendbot XLM"}
      </SmallActionBtn>
      <SmallActionBtn onClick={onDisconnect} tone="border-zinc-800 text-zinc-400 hover:text-white">
        Disconnect
      </SmallActionBtn>
    </div>
  );
}

function FreighterActionStrip(props: WalletSignerControlsProps) {
  const { freighter } = props;
  if (freighter.address) {
    return (
      <FreighterConnectedStrip
        address={freighter.address}
        busyAction={props.busyAction}
        onFundFriendbot={props.onFundFriendbot}
        onDisconnect={freighter.disconnect}
      />
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <SmallActionBtn
        onClick={() => void freighter.connect()}
        disabled={freighter.connecting}
        tone="border-sky-500/40 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25"
      >
        <Wallet className="h-3.5 w-3.5" />
        {freighter.connecting ? "Requesting Freighter..." : "Connect Freighter Extension"}
      </SmallActionBtn>
      {!freighter.detected && (
        <a
          href="https://www.freighter.app/"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-zinc-200"
        >
          Install Freighter <ExternalLink className="h-3 w-3" />
        </a>
      )}
    </div>
  );
}

function SignerModePills({
  mode,
  onSelectMode,
}: {
  mode: SignerMode;
  onSelectMode: (mode: SignerMode) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {SIGNER_OPTIONS.map((opt) => (
        <button
          key={opt.id}
          type="button"
          onClick={() => onSelectMode(opt.id)}
          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-semibold transition ${
            mode === opt.id
              ? "border-violet-500/50 bg-violet-500/15 text-white"
              : "border-zinc-800 bg-zinc-900/70 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
          }`}
        >
          <span>{opt.label}</span>
          <span className="font-mono text-[10px] text-zinc-400">{opt.hint}</span>
        </button>
      ))}
    </div>
  );
}

export function WalletSignerControls(props: WalletSignerControlsProps) {
  const activeError = props.actionError || props.cavos.authError || props.freighter.error;
  return (
    <div className="mt-3 space-y-2 rounded-lg border border-zinc-800/80 bg-zinc-950/50 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SignerModePills mode={props.mode} onSelectMode={props.onSelectMode} />
        {props.mode === "sandbox" && (
          <span className="text-[11px] text-zinc-400">
            Pre-funded Testnet key active — zero wallet setup required for x402 &amp; SLA demos.
          </span>
        )}
        {props.mode === "cavos" && <CavosActionStrip {...props} />}
        {props.mode === "freighter" && <FreighterActionStrip {...props} />}
      </div>
      {props.actionNote && <p className="text-[11px] text-emerald-300">{props.actionNote}</p>}
      {activeError && <p className="text-[11px] text-rose-300">{activeError}</p>}
      {props.proof && (
        <div className="rounded border border-emerald-500/20 bg-emerald-500/5 px-2.5 py-1.5 font-mono text-[10px] text-emerald-200">
          Verified {props.proof.curve} signature ({props.proof.publicKey.slice(0, 8)}...):{" "}
          {props.proof.signatureHex.slice(0, 40)}...
        </div>
      )}
    </div>
  );
}
