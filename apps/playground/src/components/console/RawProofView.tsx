"use client";

import { Check, ChevronDown, ChevronRight, Copy, Terminal } from "lucide-react";
import { useCallback, useState } from "react";
import type { RawProofBundle, RawProofSection } from "./types";

function ProofCopyButton({ copied, onCopy }: { copied: boolean; onCopy: () => void }) {
  return (
    <button
      type="button"
      onClick={onCopy}
      className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-1 text-[11px] font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
      title="Copy raw payload"
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-emerald-600" />
      ) : (
        <Copy className="h-3.5 w-3.5" />
      )}
      <span>{copied ? "Copied" : "Copy"}</span>
    </button>
  );
}

function ProofToggleHeader({
  section,
  open,
  onToggle,
}: {
  section: RawProofSection;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="flex min-w-0 flex-1 items-center gap-2 text-left text-xs font-medium text-slate-800 hover:text-slate-950"
    >
      {open ? (
        <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
      ) : (
        <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
      )}
      <span className="truncate">{section.title}</span>
      {section.badge && (
        <span className="shrink-0 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">
          {section.badge}
        </span>
      )}
    </button>
  );
}

function ProofDisclosureRow({ section }: { section: RawProofSection }) {
  const [open, setOpen] = useState(Boolean(section.defaultOpen));
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(section.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard unavailable
    }
  }, [section.content]);

  return (
    <div className="rounded-lg border border-slate-200 bg-white">
      <div className="flex items-center justify-between gap-2 px-3 py-2.5">
        <ProofToggleHeader section={section} open={open} onToggle={() => setOpen((v) => !v)} />
        <ProofCopyButton copied={copied} onCopy={() => void handleCopy()} />
      </div>
      {open && (
        <div className="border-t border-slate-200 bg-slate-50 p-3">
          <pre className="max-h-56 overflow-auto font-mono text-[11px] leading-relaxed text-slate-700">
            <code>{section.content}</code>
          </pre>
        </div>
      )}
    </div>
  );
}

export function RawProofView({ proof }: { proof: RawProofBundle | null }) {
  if (!proof || proof.sections.length === 0) {
    return (
      <div className="p-5">
        <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 p-5 text-center">
          <Terminal className="mx-auto h-4 w-4 text-slate-400" />
          <p className="mt-2 text-xs font-medium text-slate-700">No live proof captured yet</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            Execute the workflow on the left to inspect HTTP 402 headers, Stellar XDR envelopes,
            contract IDs, and raw JSON responses here.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3 p-4">
      <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
        {proof.summary}
      </div>
      <div className="space-y-2">
        {proof.sections.map((section) => (
          <ProofDisclosureRow key={section.id} section={section} />
        ))}
      </div>
    </div>
  );
}
