"use client";

import { Check, Copy } from "lucide-react";
import { useCallback, useState, type ReactNode } from "react";
import { HighlightedCode, type CodeLang } from "./highlight";

export interface CodeTab {
  id: string;
  label: string;
}

interface DarkCodePanelProps {
  filename: string;
  code: string;
  lang: CodeLang;
  tabs?: readonly CodeTab[];
  activeTab?: string;
  onSelectTab?: (id: string) => void;
  footer?: ReactNode;
  embedded?: boolean;
  className?: string;
}

export function useCopyText(text: string) {
  const [copied, setCopied] = useState(false);
  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard API unavailable in restricted context
    }
  }, [text]);
  return { copied, copy };
}

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const { copied, copy } = useCopyText(text);
  return (
    <button
      type="button"
      onClick={() => void copy()}
      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-700/80 bg-slate-800/70 px-2.5 py-1 text-[11px] font-medium text-slate-300 transition hover:border-slate-600 hover:bg-slate-800 hover:text-white"
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-emerald-400" />
      ) : (
        <Copy className="h-3.5 w-3.5 text-slate-400" />
      )}
      {copied ? "Copied" : label}
    </button>
  );
}

function WindowDots() {
  return (
    <div className="flex shrink-0 items-center gap-1.5" aria-hidden>
      <span className="h-2.5 w-2.5 rounded-full bg-rose-500/75" />
      <span className="h-2.5 w-2.5 rounded-full bg-amber-400/75" />
      <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/75" />
    </div>
  );
}

function CodeTabPills(props: {
  tabs: readonly CodeTab[];
  activeTab?: string;
  onSelectTab?: (id: string) => void;
}) {
  return (
    <div className="flex items-center gap-0.5 rounded-md border border-slate-800 bg-slate-900/90 p-0.5">
      {props.tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => props.onSelectTab?.(tab.id)}
          className={`whitespace-nowrap rounded px-2.5 py-0.5 text-[11px] font-medium transition ${
            props.activeTab === tab.id
              ? "bg-[#2563EB] text-white shadow-xs"
              : "text-slate-400 hover:text-slate-200"
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

export function DarkCodePanel(props: DarkCodePanelProps) {
  const frame = props.embedded
    ? ""
    : "overflow-hidden rounded-xl border border-[#1E293B] shadow-float";

  return (
    <div className={`bg-[#0B1120] ${frame} ${props.className ?? ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#1E293B] bg-[#0F172A]/85 px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-3">
          <WindowDots />
          <span className="truncate font-mono text-[11px] text-slate-400">{props.filename}</span>
        </div>
        <div className="flex items-center gap-2">
          {props.tabs && (
            <CodeTabPills
              tabs={props.tabs}
              activeTab={props.activeTab}
              onSelectTab={props.onSelectTab}
            />
          )}
          <CopyButton text={props.code} />
        </div>
      </div>
      <div className="dark-scroll overflow-x-auto px-4 py-4">
        <HighlightedCode code={props.code} lang={props.lang} compact={props.embedded} />
      </div>
      {props.footer}
    </div>
  );
}
