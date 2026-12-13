"use client";

import { ChevronDown, ChevronUp, Code2, Terminal } from "lucide-react";
import { CodeSnippetPanel, type SnippetMode } from "../CodeSnippetPanel";
import { RawProofView } from "./RawProofView";
import type { InspectorTab, RawProofBundle } from "./types";

interface DeveloperInspectorProps {
  mode: SnippetMode;
  priceUsd: string;
  payTo: string;
  network: string;
  activeTab: InspectorTab;
  onSelectTab: (tab: InspectorTab) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  proof: RawProofBundle | null;
}

function InspectorSegmentButtons(props: {
  activeTab: InspectorTab;
  hasProof: boolean;
  onSelectTab: (tab: InspectorTab) => void;
}) {
  const tabCls = (active: boolean) =>
    `inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1 text-xs font-semibold transition ${
      active
        ? "bg-[#2563EB] text-white shadow-xs"
        : "text-slate-400 hover:bg-slate-800 hover:text-slate-100"
    }`;

  return (
    <div className="grid grid-cols-2 gap-1 rounded-lg border border-slate-800 bg-slate-900 p-0.5">
      <button
        type="button"
        onClick={() => props.onSelectTab("sdk")}
        className={tabCls(props.activeTab === "sdk")}
      >
        <Code2 className="h-3.5 w-3.5" />
        5-Line SDK
      </button>
      <button
        type="button"
        onClick={() => props.onSelectTab("proof")}
        className={tabCls(props.activeTab === "proof")}
      >
        <Terminal className="h-3.5 w-3.5" />
        <span>Raw Proof</span>
        {props.hasProof && <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />}
      </button>
    </div>
  );
}

function InspectorTabBar(props: {
  activeTab: InspectorTab;
  hasProof: boolean;
  collapsed: boolean;
  onSelectTab: (tab: InspectorTab) => void;
  onToggleCollapse: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-[#1E293B] bg-[#0F172A] px-3.5 py-2.5">
      <InspectorSegmentButtons
        activeTab={props.activeTab}
        hasProof={props.hasProof}
        onSelectTab={props.onSelectTab}
      />
      <button
        type="button"
        onClick={props.onToggleCollapse}
        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
        title={props.collapsed ? "Expand inspector" : "Collapse inspector"}
      >
        {props.collapsed ? (
          <>
            <span>Expand</span>
            <ChevronDown className="h-4 w-4" />
          </>
        ) : (
          <ChevronUp className="h-4 w-4" />
        )}
      </button>
    </div>
  );
}

export function DeveloperInspector(props: DeveloperInspectorProps) {
  const hasProof = Boolean(props.proof && props.proof.sections.length > 0);

  return (
    <aside className="overflow-hidden rounded-xl border border-[#1E293B] bg-[#0B1120] shadow-float">
      <InspectorTabBar
        activeTab={props.activeTab}
        hasProof={hasProof}
        collapsed={props.collapsed}
        onSelectTab={props.onSelectTab}
        onToggleCollapse={props.onToggleCollapse}
      />
      {!props.collapsed && (
        <div>
          {props.activeTab === "sdk" ? (
            <CodeSnippetPanel
              mode={props.mode}
              priceUsd={props.priceUsd}
              payTo={props.payTo}
              network={props.network}
              slaTimeoutMs={15_000}
            />
          ) : (
            <RawProofView proof={props.proof} />
          )}
        </div>
      )}
    </aside>
  );
}
