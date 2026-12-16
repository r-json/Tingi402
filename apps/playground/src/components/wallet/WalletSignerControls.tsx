"use client";

import { Droplets, ExternalLink, KeyRound, LogIn, LogOut, ShieldCheck, Wallet } from "lucide-react";
import type { ReactNode } from "react";
import type { CavosBridgeState, CavosProofResult, SignerMode } from "./types";
import type { FreighterWalletState } from "./useFreighterWallet";

const SIGNER_OPTIONS: Array<{ id: SignerMode; label: string; hint: string }> = [
  { id: "sandbox", label: "Sandbox", hint: "1-Click" },
  { id: "cavos", label: "Cavos", hint: "0 XLM" },
  { id: "freighter", label: "Varial", hint: "Freighter" },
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

function DrawerActionBtn(props: {
  onClick: () => void;
  disabled?: boolean;
  tone?: string;
  children: ReactNode;
}) {
  const tone =
    props.tone ??
    "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50";
  return (
    <button
      type="button"
      onClick={props.onClick}
      disabled={props.disabled}
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition disabled:opacity-50 ${tone}`}
    >
      {props.children}
    </button>
  );
}

function CavosUtilityButtons(props: WalletSignerControlsProps) {
  const { cavos, busyAction } = props;
  const busy = Boolean(busyAction);
  return (
    <div className="flex flex-wrap gap-2">
      {cavos.isUndeployed && (
        <DrawerActionBtn
          onClick={props.onActivateCavos}
          disabled={busy}
          tone="border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
        >
          <ShieldCheck className="h-4 w-4" />
          {busyAction === "activate" ? "Activating..." : "Activate (0 XLM)"}
        </DrawerActionBtn>
      )}
      <DrawerActionBtn onClick={props.onAddCavosUsdc} disabled={busy}>
        <ShieldCheck className="h-4 w-4 text-slate-500" />
        {busyAction === "trustline" ? "Adding..." : "Add USDC Trustline"}
      </DrawerActionBtn>
      <DrawerActionBtn onClick={() => props.onFundFriendbot(cavos.address!)} disabled={busy}>
        <Droplets className="h-4 w-4 text-sky-600" />
        {busyAction === "faucet" ? "Funding..." : "Friendbot XLM"}
      </DrawerActionBtn>
      <DrawerActionBtn onClick={props.onSignCavosProof} disabled={busy}>
        <KeyRound className="h-4 w-4 text-slate-500" />
        {busyAction === "proof" ? "Signing..." : "Sign Proof"}
      </DrawerActionBtn>
    </div>
  );
}

function CavosSignedInActions(props: WalletSignerControlsProps) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="truncate font-medium text-slate-700">
          {props.cavos.userEmail || props.cavos.userProvider || "Cavos Account Active"}
        </span>
        <DrawerActionBtn onClick={props.cavos.logout}>
          <LogOut className="h-4 w-4 text-slate-500" />
          Sign Out
        </DrawerActionBtn>
      </div>
      <CavosUtilityButtons {...props} />
    </div>
  );
}

function CavosActionStrip(props: WalletSignerControlsProps) {
  const { cavos } = props;
  if (!cavos.enabled) {
    return (
      <p className="text-xs text-amber-800">
        Set <code className="font-mono">NEXT_PUBLIC_CAVOS_APP_ID</code> to enable embedded login.
      </p>
    );
  }
  if (!cavos.isAuthenticated || !cavos.address) {
    return (
      <button
        type="button"
        onClick={cavos.openModal}
        disabled={cavos.isLoading}
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
      >
        <LogIn className="h-4 w-4" />
        {cavos.isLoading ? "Connecting Cavos..." : "Sign in with Cavos (Email / Google / GitHub)"}
      </button>
    );
  }
  return <CavosSignedInActions {...props} />;
}

function FreighterActionStrip(props: WalletSignerControlsProps) {
  const { freighter } = props;
  if (freighter.address) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <DrawerActionBtn
          onClick={() => props.onFundFriendbot(freighter.address!)}
          disabled={Boolean(props.busyAction)}
        >
          <Droplets className="h-4 w-4 text-sky-600" />
          {props.busyAction === "faucet" ? "Funding..." : "Friendbot XLM"}
        </DrawerActionBtn>
        <DrawerActionBtn onClick={freighter.disconnect}>Disconnect</DrawerActionBtn>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <DrawerActionBtn
        onClick={() => void freighter.connect()}
        disabled={freighter.connecting}
        tone="border-slate-900 bg-slate-900 text-white hover:bg-slate-800"
      >
        <Wallet className="h-4 w-4" />
        {freighter.connecting ? "Connecting..." : "Connect Varial (Freighter)"}
      </DrawerActionBtn>
      {!freighter.detected && (
        <a
          href="https://varialwallet.com/"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-xs font-medium text-[#FA5D19] hover:underline"
        >
          Install Varial <ExternalLink className="h-4 w-4" />
        </a>
      )}
    </div>
  );
}

function SignerModeTabs({
  mode,
  onSelectMode,
}: {
  mode: SignerMode;
  onSelectMode: (mode: SignerMode) => void;
}) {
  return (
    <div className="grid grid-cols-3 gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1">
      {SIGNER_OPTIONS.map((opt) => (
        <button
          key={opt.id}
          type="button"
          onClick={() => onSelectMode(opt.id)}
          className={`rounded-md px-2 py-1.5 text-center text-xs font-medium transition ${
            mode === opt.id
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <div>{opt.label}</div>
          <div className="font-mono text-[10px] text-slate-500">{opt.hint}</div>
        </button>
      ))}
    </div>
  );
}

export function WalletSignerControls(props: WalletSignerControlsProps) {
  const modeError =
    props.mode === "cavos"
      ? props.cavos.authError
      : props.mode === "freighter"
        ? props.freighter.error
        : null;
  const activeError = props.actionError || modeError;
  return (
    <div className="space-y-3">
      <SignerModeTabs mode={props.mode} onSelectMode={props.onSelectMode} />
      <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
        {props.mode === "sandbox" && (
          <p className="text-xs leading-relaxed text-slate-600">
            Pre-funded Stellar Testnet sandbox key is active. Zero wallet setup is required to run
            live x402 and SLA escrow demos.
          </p>
        )}
        {props.mode === "cavos" && <CavosActionStrip {...props} />}
        {props.mode === "freighter" && <FreighterActionStrip {...props} />}
      </div>
      {props.actionNote && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
          {props.actionNote}
        </div>
      )}
      {activeError && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {activeError}
        </div>
      )}
      {props.proof && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 font-mono text-[11px] text-emerald-800">
          Verified {props.proof.curve} signature ({props.proof.publicKey.slice(0, 8)}...):{" "}
          {props.proof.signatureHex.slice(0, 32)}...
        </div>
      )}
    </div>
  );
}
