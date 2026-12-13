"use client";

import { ChevronDown, ChevronRight, Terminal } from "lucide-react";
import { useState, type ReactNode } from "react";
import { RawProofView } from "./RawProofView";
import type { RawProofBundle } from "./types";

interface UnderTheHoodDrawerProps {
  title: string;
  subtitle?: string;
  proof: RawProofBundle | null;
  extraContent?: ReactNode;
}

function DrawerToggleHeader(props: {
  title: string;
  subtitle?: string;
  hasProof: boolean;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={props.onToggle}
      className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-[#0F172A]"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <Terminal className="h-4 w-4 shrink-0 text-[#3B82F6]" />
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-100">
            <span className="truncate">{props.title}</span>
            {props.hasProof && (
              <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-medium text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Live Proof Ready
              </span>
            )}
          </div>
          {props.subtitle && (
            <div className="mt-0.5 truncate text-[11px] text-slate-400">{props.subtitle}</div>
          )}
        </div>
      </div>
      <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-slate-400">
        <span>{props.open ? "Hide" : "Inspect"}</span>
        {props.open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
      </span>
    </button>
  );
}

export function UnderTheHoodDrawer(props: UnderTheHoodDrawerProps) {
  const [open, setOpen] = useState(false);
  const hasProof = Boolean(props.proof && props.proof.sections.length > 0);

  return (
    <div className="overflow-hidden rounded-xl border border-[#1E293B] bg-[#0B1120] shadow-card">
      <DrawerToggleHeader
        title={props.title}
        subtitle={props.subtitle}
        hasProof={hasProof}
        open={open}
        onToggle={() => setOpen((v) => !v)}
      />
      {open && (
        <div className="border-t border-[#1E293B]">
          {props.extraContent}
          <RawProofView proof={props.proof} />
        </div>
      )}
    </div>
  );
}
