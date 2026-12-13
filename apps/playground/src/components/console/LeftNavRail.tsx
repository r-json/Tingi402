"use client";

import { ExternalLink, Lock, QrCode, Zap } from "lucide-react";
import { WORKFLOW_NAV_ITEMS, type ConsoleModuleId, type NetworkHealthState } from "./types";

interface LeftNavRailProps {
  activeModule: ConsoleModuleId;
  onSelectModule: (id: ConsoleModuleId) => void;
  health: NetworkHealthState;
}

const MODULE_ICONS: Record<ConsoleModuleId, typeof Zap> = {
  x402: Zap,
  "sla-escrow": Lock,
  cashout: QrCode,
};

function HealthRow({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div className="flex items-center justify-between text-xs">
      <span className="text-slate-600">{label}</span>
      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-500">
        <span className={`h-2 w-2 rounded-full ${ok ? "bg-emerald-500" : "bg-amber-400"}`} />
        {ok ? "Live" : "Sync"}
      </span>
    </div>
  );
}

function NetworkHealthCard({ health }: { health: NetworkHealthState }) {
  return (
    <div className="mt-auto space-y-3 pt-6">
      <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-3">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          Network Health
        </div>
        <div className="mt-2.5 space-y-2">
          <HealthRow label="Stellar Testnet" ok={health.stellarOk} />
          <HealthRow label="Reflector Oracle" ok={health.reflectorOk} />
          <HealthRow label="Gaian v2 FX" ok={health.gaianOk} />
        </div>
      </div>
      <a
        href="https://github.com/r-json/Tingi402"
        target="_blank"
        rel="noreferrer"
        className="flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"
      >
        <span>GitHub Repository</span>
        <ExternalLink className="h-4 w-4 text-slate-400" />
      </a>
    </div>
  );
}

function MobileWorkflowTabs({
  activeModule,
  onSelectModule,
}: {
  activeModule: ConsoleModuleId;
  onSelectModule: (id: ConsoleModuleId) => void;
}) {
  return (
    <nav className="border-b border-slate-200 bg-white px-4 py-2.5 lg:hidden">
      <div className="grid grid-cols-3 gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1">
        {WORKFLOW_NAV_ITEMS.map((item) => {
          const isActive = activeModule === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectModule(item.id)}
              className={`rounded-md px-2 py-1.5 text-center text-xs font-medium transition ${
                isActive ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
              }`}
            >
              {item.title}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

function DesktopWorkflowList({
  activeModule,
  onSelectModule,
}: {
  activeModule: ConsoleModuleId;
  onSelectModule: (id: ConsoleModuleId) => void;
}) {
  return (
    <div className="space-y-1">
      {WORKFLOW_NAV_ITEMS.map((item) => {
        const Icon = MODULE_ICONS[item.id];
        const isActive = activeModule === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectModule(item.id)}
            className={`flex w-full items-start gap-2.5 rounded-lg border px-3 py-2.5 text-left transition ${
              isActive
                ? "border-slate-200 bg-slate-100/90 text-slate-900 shadow-[0_1px_1px_rgba(15,23,42,0.03)]"
                : "border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <Icon
              className={`mt-0.5 h-4 w-4 shrink-0 ${
                isActive ? "text-slate-900" : "text-slate-400"
              }`}
            />
            <div className="min-w-0">
              <div className="text-xs font-semibold">{item.title}</div>
              <div className="mt-0.5 text-[11px] text-slate-500">{item.subtitle}</div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

export function LeftNavRail({ activeModule, onSelectModule, health }: LeftNavRailProps) {
  return (
    <>
      <MobileWorkflowTabs activeModule={activeModule} onSelectModule={onSelectModule} />
      <aside className="hidden w-60 shrink-0 flex-col border-r border-slate-200 bg-white px-3 py-5 lg:flex">
        <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Live Workflows
        </div>
        <DesktopWorkflowList activeModule={activeModule} onSelectModule={onSelectModule} />
        <NetworkHealthCard health={health} />
      </aside>
    </>
  );
}
