"use client";

import { useCallback, useState } from "react";
import { StepStoryHeader } from "./console/StepStoryHeader";
import { TopUtilityBar } from "./console/TopUtilityBar";
import type { CompletedStepsMap, ConsoleModuleId } from "./console/types";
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

function toStepQueryNumber(id: ConsoleModuleId): string {
  if (id === "sla-escrow") return "2";
  if (id === "cashout") return "3";
  return "1";
}

function useConsoleStepState(initialModule: ConsoleModuleId) {
  const [activeModule, setActiveModuleState] = useState<ConsoleModuleId>(initialModule);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [completed, setCompleted] = useState<CompletedStepsMap>({
    x402: false,
    "sla-escrow": false,
    cashout: false,
  });

  const setActiveModule = useCallback((next: ConsoleModuleId) => {
    setActiveModuleState(next);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.delete("tab");
      url.searchParams.set("step", toStepQueryNumber(next));
      window.history.replaceState(null, "", url.toString());
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, []);

  const markCompleted = useCallback((id: ConsoleModuleId) => {
    setCompleted((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
  }, []);

  return { activeModule, setActiveModule, drawerOpen, setDrawerOpen, completed, markCompleted };
}

function useConsoleShellModel(initialModule: ConsoleModuleId) {
  const ui = useConsoleStepState(initialModule);
  const ledger = useWalletLedger();
  const oracle = useReflectorPricing();
  const gaian = useGaianLiveRate();
  const extWallet = useExternalWalletModel(ledger.refresh);

  const onStep1Settled = useCallback(
    (delta: Omit<LedgerDeltaEvent, "id">) => {
      ledger.triggerDelta(delta);
      void ledger.refresh();
      ui.markCompleted("x402");
    },
    [ledger, ui]
  );

  const onStep2Settled = useCallback(
    (delta: Omit<LedgerDeltaEvent, "id">) => {
      ledger.triggerDelta(delta);
      void ledger.refresh();
      ui.markCompleted("sla-escrow");
    },
    [ledger, ui]
  );

  const onConnectCavos = useCallback(() => {
    if (extWallet.cavos.enabled && !extWallet.cavos.isAuthenticated) {
      extWallet.cavos.openModal();
      return;
    }
    extWallet.setMode("cavos");
    ui.setDrawerOpen(true);
  }, [extWallet, ui]);

  return { ui, ledger, oracle, gaian, extWallet, onStep1Settled, onStep2Settled, onConnectCavos };
}

type ShellModel = ReturnType<typeof useConsoleShellModel>;

function StepWorkspaces({ m }: { m: ShellModel }) {
  const payTo = m.ledger.status?.seller?.address ?? "";
  const network = m.ledger.status?.network ?? "stellar:testnet";

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className={m.ui.activeModule === "x402" ? "block" : "hidden"}>
        <InstantX402Tab
          oracle={m.oracle.oracle}
          oracleLoading={m.oracle.loading}
          oracleError={m.oracle.error}
          phpRate={m.gaian.liveRate}
          payTo={payTo}
          network={network}
          onRefreshOracle={() => void m.oracle.refresh()}
          onPaymentSettled={m.onStep1Settled}
          onNextStep={() => m.ui.setActiveModule("sla-escrow")}
        />
      </div>
      <div className={m.ui.activeModule === "sla-escrow" ? "block" : "hidden"}>
        <SlaEscrowTab
          payTo={payTo}
          network={network}
          onEscrowSettled={m.onStep2Settled}
          onNextStep={() => m.ui.setActiveModule("cashout")}
        />
      </div>
      <div className={m.ui.activeModule === "cashout" ? "block" : "hidden"}>
        <GaianCashoutTab
          liveRate={m.gaian.liveRate}
          loadingRate={m.gaian.loadingRate}
          payTo={payTo}
          network={network}
          onRateUpdate={m.gaian.setLiveRate}
          onAuditCompleted={() => m.ui.markCompleted("cashout")}
          onBackToStep1={() => m.ui.setActiveModule("x402")}
        />
      </div>
    </main>
  );
}

export function PlaygroundShell({ initialModule = "x402" }: { initialModule?: ConsoleModuleId }) {
  const m = useConsoleShellModel(initialModule);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#09090B]">
      <TopUtilityBar
        status={m.ledger.status}
        loading={m.ledger.loading}
        delta={m.ledger.delta}
        cavos={m.extWallet.cavos}
        onRefresh={m.extWallet.refreshAll}
        onConnectCavos={m.onConnectCavos}
        onOpenWalletDetails={() => m.ui.setDrawerOpen(true)}
      />
      <StepStoryHeader
        activeModule={m.ui.activeModule}
        completed={m.ui.completed}
        onSelectModule={m.ui.setActiveModule}
      />
      <StepWorkspaces m={m} />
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
    </div>
  );
}
