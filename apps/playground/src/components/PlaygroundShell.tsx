"use client";

import { ArrowUpRight, Coins, QrCode, ShieldAlert, ShieldCheck, Zap } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { CodeSnippetPanel, type SnippetMode } from "./CodeSnippetPanel";
import { InstantX402Tab } from "./InstantX402Tab";
import { SlaEscrowTab } from "./SlaEscrowTab";
import { WalletBar, type WalletStatusResponse } from "./WalletBar";

type ActiveTab = "x402" | "sla-escrow" | "cashout";

const TABS = [
  {
    id: "x402" as const,
    label: "Instant x402",
    badge: "$0.01",
    priceUsd: "0.01",
    icon: Zap,
    live: true,
  },
  {
    id: "sla-escrow" as const,
    label: "SLA Escrow",
    badge: "$1.00",
    priceUsd: "1.00",
    icon: ShieldCheck,
    live: true,
  },
  {
    id: "cashout" as const,
    label: "QR Cash-Out",
    badge: "PH QRPh",
    priceUsd: "5.00",
    icon: QrCode,
    live: false,
  },
];

const ECOSYSTEM_TOOLS = [
  "@x402/stellar",
  "OpenZeppelin Facilitator",
  "Reflector SEP-40",
  "Trustless Work Escrow",
  "Cavos Wallet",
  "Gaian v2 (chainId 148)",
];

function PlaygroundHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-[#09090b]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-400 to-sky-500 font-mono text-sm font-bold text-zinc-950 shadow-lg shadow-emerald-500/20">
            402
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold tracking-tight text-white">Tingi402</h1>
              <span className="rounded border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] font-medium text-emerald-300">
                STELLAR TESTNET
              </span>
            </div>
            <p className="text-xs text-zinc-400">
              5-line API micropayments, SLA escrow &amp; local QR cash-out on Stellar
            </p>
          </div>
        </div>
        <a
          href="https://github.com/r-json/Tingi402"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-700 hover:text-white"
        >
          GitHub
          <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
      </div>
    </header>
  );
}

function PlaygroundTabSwitcher({
  activeTab,
  onSelect,
}: {
  activeTab: ActiveTab;
  onSelect: (tab: ActiveTab) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-zinc-800/80 pb-3">
      {TABS.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onSelect(tab.id)}
            className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold transition ${
              isActive
                ? "border-emerald-500/50 bg-emerald-500/15 text-white shadow-sm"
                : "border-zinc-800 bg-[#111114] text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
            }`}
          >
            <Icon className={`h-3.5 w-3.5 ${isActive ? "text-emerald-400" : "text-zinc-500"}`} />
            <span>{tab.label}</span>
            <span
              className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                isActive ? "bg-emerald-500/20 text-emerald-300" : "bg-zinc-900 text-zinc-500"
              }`}
            >
              {tab.badge}
            </span>
            {tab.live && <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />}
          </button>
        );
      })}
    </div>
  );
}

function GaianCashoutPreview() {
  return (
    <div className="space-y-4 rounded-xl border border-zinc-800/90 bg-[#111114] p-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <QrCode className="h-5 w-5 text-sky-400" />
          <h2 className="text-base font-semibold text-white">
            Gaian v2 PH QRPh / GCash (Sprint 3)
          </h2>
        </div>
        <span className="rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-0.5 font-mono text-[11px] text-zinc-300">
          Scheduled · Day 5
        </span>
      </div>
      <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-zinc-200">
          <ShieldAlert className="h-4 w-4 text-amber-400" />
          6-Point Stellar XDR Security Audit (Zero Blind Signing)
        </div>
        <div className="mt-2 grid grid-cols-2 gap-1.5 font-mono text-[11px] text-zinc-400 sm:grid-cols-3">
          <span>1. Payer Match</span>
          <span>2. Deposit Address</span>
          <span>3. Asset (USDC/XLM)</span>
          <span>4. Exact Amount</span>
          <span>5. MEMO_TEXT Exact</span>
          <span>6. Timebounds Valid</span>
        </div>
      </div>
    </div>
  );
}

function EcosystemStackCard() {
  return (
    <div className="mt-4 rounded-xl border border-zinc-800/80 bg-[#111114] p-4">
      <div className="flex items-center gap-2 text-xs font-semibold text-zinc-200">
        <Coins className="h-3.5 w-3.5 text-emerald-400" />
        Audited Stellar Ecosystem Stack (Zero Custom Rust)
      </div>
      <div className="mt-2.5 flex flex-wrap gap-1.5 font-mono text-[10px]">
        {ECOSYSTEM_TOOLS.map((tool) => (
          <span
            key={tool}
            className="rounded border border-zinc-800 bg-zinc-950 px-2 py-1 text-zinc-300"
          >
            {tool}
          </span>
        ))}
      </div>
    </div>
  );
}

function useWalletStatus() {
  const [status, setStatus] = useState<WalletStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/wallet/status", { cache: "no-store" });
      if (res.ok) setStatus((await res.json()) as WalletStatusResponse);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { status, loading, refresh };
}

export function PlaygroundShell() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("x402");
  const wallet = useWalletStatus();
  const activeMeta = TABS.find((t) => t.id === activeTab) ?? TABS[0]!;
  const snippetMode: SnippetMode = activeTab;

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100">
      <PlaygroundHeader />
      <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
        <WalletBar status={wallet.status} loading={wallet.loading} onRefresh={wallet.refresh} />
        <PlaygroundTabSwitcher activeTab={activeTab} onSelect={setActiveTab} />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-7">
            {activeTab === "x402" && <InstantX402Tab onPaymentSettled={wallet.refresh} />}
            {activeTab === "sla-escrow" && <SlaEscrowTab onEscrowSettled={wallet.refresh} />}
            {activeTab === "cashout" && <GaianCashoutPreview />}
          </div>
          <div className="lg:sticky lg:top-20 lg:col-span-5">
            <CodeSnippetPanel
              mode={snippetMode}
              priceUsd={activeMeta.priceUsd}
              payTo={wallet.status?.seller?.address ?? ""}
              network={wallet.status?.network ?? "stellar:testnet"}
              slaTimeoutMs={15_000}
            />
            <EcosystemStackCard />
          </div>
        </div>
      </main>
    </div>
  );
}
