"use client";

import { useCallback, useState, type ReactNode } from "react";
import { DeveloperInspector } from "./console/DeveloperInspector";
import { LeftNavRail } from "./console/LeftNavRail";
import { TopUtilityBar } from "./console/TopUtilityBar";
import {
  WORKFLOW_NAV_ITEMS,
  type ConsoleModuleId,
  type InspectorTab,
  type RawProofBundle,
} from "./console/types";
import {
  useExternalWalletModel,
  useGaianLiveRate,
  useReflectorPricing,
  useWalletLedger,
} from "./console/useConsoleData";
import { GaianCashoutTab } from "./GaianCashoutTab";
import { InstantX402Tab } from "./InstantX402Tab";
import { SlaEscrowTab } from "./SlaEscrowTab";
import type { LedgerDeltaEvent } from "./wallet/types";
import { WalletDetailsDrawer } from "./wallet/WalletDetailsDrawer";

function toTabQueryValue(id: ConsoleModuleId): string {
  return id === "sla-escrow" ? "sla" : id;
}

function useProofRegistry() {
  const [proofs, setProofs] = useState<Record<ConsoleModuleId, RawProofBundle | null>>({
    x402: null,
    "sla-escrow": null,
    cashout: null,
  });
  const setX402Proof = useCallback((p: RawProofBundle | null) => {
    setProofs((prev) => ({ ...prev, x402: p }));
  }, []);
  const setSlaProof = useCallback((p: RawProofBundle | null) => {
    setProofs((prev) => ({ ...prev, "sla-escrow": p }));
  }, []);
  const setCashoutProof = useCallback((p: RawProofBundle | null) => {
    setProofs((prev) => ({ ...prev, cashout: p }));
  }, []);
  return { proofs, setX402Proof, setSlaProof, setCashoutProof };
}

function useConsoleUiState(initialModule: ConsoleModuleId) {
  const [activeModule, setActiveModuleState] = useState<ConsoleModuleId>(initialModule);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>("sdk");
  const [inspectorCollapsed, setInspectorCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const setActiveModule = useCallback((next: ConsoleModuleId) => {
    setActiveModuleState(next);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", toTabQueryValue(next));
      window.history.replaceState(null, "", url.toString());
    }
  }, []);

  const openRawProof = useCallback(() => {
    setInspectorCollapsed(false);
    setInspectorTab("proof");
  }, []);

  return {
    activeModule,
    setActiveModule,
    inspectorTab,
    setInspectorTab,
    inspectorCollapsed,
    toggleInspector: () => setInspectorCollapsed((v) => !v),
    drawerOpen,
    setDrawerOpen,
    openRawProof,
  };
}

function useConsoleShellModel(initialModule: ConsoleModuleId) {
  const ui = useConsoleUiState(initialModule);
  const ledger = useWalletLedger();
  const oracle = useReflectorPricing();
  const gaian = useGaianLiveRate();
  const extWallet = useExternalWalletModel(ledger.refresh);
  const proofReg = useProofRegistry();

  const onLedgerSettled = useCallback(
    (delta: Omit<LedgerDeltaEvent, "id">) => {
      ledger.triggerDelta(delta);
      void ledger.refresh();
    },
    [ledger]
  );

  const onConnectCavos = useCallback(() => {
    if (extWallet.cavos.enabled && !extWallet.cavos.isAuthenticated) {
      extWallet.cavos.openModal();
      return;
    }
    extWallet.setMode("cavos");
    ui.setDrawerOpen(true);
  }, [extWallet, ui]);

  return { ui, ledger, oracle, gaian, extWallet, proofReg, onLedgerSettled, onConnectCavos };
}

type ShellModel = ReturnType<typeof useConsoleShellModel>;

function X402ModuleSlot({ m, inspector }: { m: ShellModel; inspector: ReactNode }) {
  return (
    <div className={m.ui.activeModule === "x402" ? "block" : "hidden"}>
      <InstantX402Tab
        oracle={m.oracle.oracle}
        oracleLoading={m.oracle.loading}
        oracleError={m.oracle.error}
        phpRate={m.gaian.liveRate}
        onRefreshOracle={() => void m.oracle.refresh()}
        onPaymentSettled={m.onLedgerSettled}
        onProofChange={m.proofReg.setX402Proof}
        onOpenRawProof={m.ui.openRawProof}
        inspector={inspector}
      />
    </div>
  );
}

function WorkspaceModules({ m, inspector }: { m: ShellModel; inspector: ReactNode }) {
  return (
    <main className="min-w-0 flex-1 px-4 py-5 sm:px-5 lg:px-6">
      <div className="mx-auto max-w-[1400px]">
        <X402ModuleSlot m={m} inspector={inspector} />
        <div className={m.ui.activeModule === "sla-escrow" ? "block" : "hidden"}>
          <SlaEscrowTab
            onEscrowSettled={m.onLedgerSettled}
            onProofChange={m.proofReg.setSlaProof}
            onOpenRawProof={m.ui.openRawProof}
            inspector={inspector}
          />
        </div>
        <div className={m.ui.activeModule === "cashout" ? "block" : "hidden"}>
          <GaianCashoutTab
            liveRate={m.gaian.liveRate}
            loadingRate={m.gaian.loadingRate}
            onRateUpdate={m.gaian.setLiveRate}
            onProofChange={m.proofReg.setCashoutProof}
            onOpenRawProof={m.ui.openRawProof}
            inspector={inspector}
          />
        </div>
      </div>
    </main>
  );
}

function ConsoleInspectorSlot({ m }: { m: ShellModel }) {
  const activeMeta =
    WORKFLOW_NAV_ITEMS.find((t) => t.id === m.ui.activeModule) ?? WORKFLOW_NAV_ITEMS[0]!;
  return (
    <DeveloperInspector
      mode={m.ui.activeModule}
      priceUsd={activeMeta.priceUsd}
      payTo={m.ledger.status?.seller?.address ?? ""}
      network={m.ledger.status?.network ?? "stellar:testnet"}
      activeTab={m.ui.inspectorTab}
      onSelectTab={m.ui.setInspectorTab}
      collapsed={m.ui.inspectorCollapsed}
      onToggleCollapse={m.ui.toggleInspector}
      proof={m.proofReg.proofs[m.ui.activeModule]}
    />
  );
}

function ConsoleDrawerSlot({ m }: { m: ShellModel }) {
  return (
    <WalletDetailsDrawer
      open={m.ui.drawerOpen}
      onClose={() => m.ui.setDrawerOpen(false)}
      status={m.ledger.status}
      loading={m.ledger.loading}
      mode={m.extWallet.mode}
      onSelectMode={m.extWallet.setMode}
      cavos={m.extWallet.cavos}
      freighter={m.extWallet.freighter}
      externalAccount={m.extWallet.externalAccount}
      onRefreshAll={m.extWallet.refreshAll}
      {...m.extWallet.actions}
    />
  );
}

export function PlaygroundShell({ initialModule = "x402" }: { initialModule?: ConsoleModuleId }) {
  const m = useConsoleShellModel(initialModule);
  const health = {
    stellarOk: Boolean(m.ledger.status?.ok),
    reflectorOk: Boolean(m.oracle.oracle?.ok),
    gaianOk: Boolean(m.gaian.liveRate),
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#09090B]">
      <TopUtilityBar
        status={m.ledger.status}
        loading={m.ledger.loading}
        delta={m.ledger.delta}
        cavos={m.extWallet.cavos}
        onRefresh={m.extWallet.refreshAll}
        onConnectCavos={m.onConnectCavos}
        onOpenWalletDetails={() => m.ui.setDrawerOpen(true)}
      />
      <div className="flex min-h-[calc(100vh-3.5rem)] flex-col lg:flex-row">
        <LeftNavRail
          activeModule={m.ui.activeModule}
          onSelectModule={m.ui.setActiveModule}
          health={health}
        />
        <WorkspaceModules m={m} inspector={<ConsoleInspectorSlot m={m} />} />
      </div>
      <ConsoleDrawerSlot m={m} />
    </div>
  );
}
