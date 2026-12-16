"use client";

import { motion } from "framer-motion";
import { Activity, Code2, ExternalLink, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { CodeSnippetPanel, type SnippetMode } from "../CodeSnippetPanel";
import { RawProofView } from "./RawProofView";
import type { RawProofBundle, WorkbenchEventItem } from "./types";

type WorkbenchTabId = "code" | "events" | "proof";

interface DeveloperWorkbenchProps {
  mode: SnippetMode;
  priceUsd: string;
  payTo: string;
  network: string;
  events: readonly WorkbenchEventItem[];
  proof: RawProofBundle | null;
}

const BADGE_TONES = {
  emerald: {
    dot: "bg-emerald-400",
    pill: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  },
  amber: {
    dot: "bg-amber-400",
    pill: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  },
  rose: {
    dot: "bg-rose-400",
    pill: "border-rose-500/30 bg-rose-500/10 text-rose-300",
  },
  neutral: {
    dot: "bg-neutral-500",
    pill: "border-white/10 bg-[#141414] text-neutral-300",
  },
} as const;

const TABS = [
  { id: "code" as const, label: "5-Line Code", icon: Code2 },
  { id: "events" as const, label: "Live Event Log", icon: Activity },
  { id: "proof" as const, label: "Judge Proof", icon: ShieldCheck },
] as const;

function WorkbenchHeaderTabs(props: {
  mode: SnippetMode;
  activeTab: WorkbenchTabId;
  hasProof: boolean;
  onSelect: (id: WorkbenchTabId) => void;
}) {
  return (
    <div className="flex items-center gap-1 border-b border-white/[0.08] bg-black px-3 py-2.5">
      {TABS.map((tab) => {
        const Icon = tab.icon;
        const active = props.activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => props.onSelect(tab.id)}
            className={`relative inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
              active ? "text-white" : "text-neutral-400 hover:text-neutral-200"
            }`}
          >
            {active && (
              <motion.span
                layoutId={`workbench-tab-${props.mode}`}
                transition={{ type: "spring", stiffness: 450, damping: 34 }}
                className="absolute inset-0 rounded-lg border border-white/10 bg-[#161616]"
              />
            )}
            <Icon className="relative z-10 h-3.5 w-3.5 shrink-0" />
            <span className="relative z-10">{tab.label}</span>
            {tab.id === "proof" && props.hasProof && (
              <span className="relative z-10 h-1.5 w-1.5 rounded-full bg-emerald-400" />
            )}
          </button>
        );
      })}
    </div>
  );
}

function EventLogMetaRow({ meta, explorerUrl }: { meta?: string; explorerUrl?: string }) {
  if (!meta && !explorerUrl) return null;
  return (
    <div className="mt-1 flex flex-wrap items-center gap-3 font-mono text-[11px] text-neutral-500">
      {meta && <span>{meta}</span>}
      {explorerUrl && (
        <a
          href={explorerUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-[#FF854F] hover:underline"
        >
          <span>Verify on Stellar Expert</span>
          <ExternalLink className="h-3 w-3" />
        </a>
      )}
    </div>
  );
}

function EventLogRow({ item }: { item: WorkbenchEventItem }) {
  const style = BADGE_TONES[item.tone];
  return (
    <div className="relative pl-6">
      <span
        className={`absolute left-0 top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-[#080808] ${style.dot}`}
      />
      <div className="flex flex-wrap items-center gap-1.5 text-xs leading-6 text-neutral-300">
        <span
          className={`whitespace-nowrap rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${style.pill}`}
        >
          {item.badge}
        </span>
        {item.tokens.map((tok, idx) =>
          tok.pill ? (
            <span
              key={idx}
              className="whitespace-nowrap rounded-md border border-white/10 bg-[#141414] px-1.5 py-0.5 font-mono text-[11px] text-neutral-200"
            >
              {tok.text}
            </span>
          ) : (
            <span key={idx}>{tok.text}</span>
          )
        )}
      </div>
      <EventLogMetaRow meta={item.meta} explorerUrl={item.explorerUrl} />
    </div>
  );
}

function LiveEventLogView({ events }: { events: readonly WorkbenchEventItem[] }) {
  return (
    <div className="p-4">
      <div className="relative space-y-4 pl-1 before:absolute before:bottom-2 before:left-[8px] before:top-2 before:w-px before:bg-white/10">
        {events.map((item) => (
          <EventLogRow key={item.id} item={item} />
        ))}
      </div>
    </div>
  );
}

export function DeveloperWorkbench(props: DeveloperWorkbenchProps) {
  const [activeTab, setActiveTab] = useState<WorkbenchTabId>("code");
  const hasProof = Boolean(
    props.proof && (props.proof.sections.length > 0 || props.proof.headerBadge)
  );

  return (
    <aside className="relative overflow-hidden rounded-2xl border border-white/[0.09] bg-[#080808] text-white shadow-card lg:sticky lg:top-20">
      <div
        className="resend-top-sheen pointer-events-none absolute inset-x-0 top-0 h-px"
        aria-hidden
      />
      <WorkbenchHeaderTabs
        mode={props.mode}
        activeTab={activeTab}
        hasProof={hasProof}
        onSelect={setActiveTab}
      />
      {activeTab === "code" && (
        <CodeSnippetPanel
          mode={props.mode}
          priceUsd={props.priceUsd}
          payTo={props.payTo}
          network={props.network}
        />
      )}
      {activeTab === "events" && <LiveEventLogView events={props.events} />}
      {activeTab === "proof" && <RawProofView proof={props.proof} />}
    </aside>
  );
}
