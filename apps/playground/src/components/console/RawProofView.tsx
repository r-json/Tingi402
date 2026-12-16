"use client";

import { ChevronDown, ChevronRight, ExternalLink, ShieldCheck, Terminal } from "lucide-react";
import { useState } from "react";
import { CopyButton } from "../code/DarkCodePanel";
import { HighlightedCode } from "../code/highlight";
import type { RawProofBundle, RawProofHeaderBadge, RawProofSection } from "./types";

function isJsonLike(content: string): boolean {
  const trimmed = content.trim();
  return trimmed.startsWith("{") || trimmed.startsWith("[");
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
      className="flex min-w-0 flex-1 items-center gap-2 text-left text-xs font-medium text-neutral-200 hover:text-white"
    >
      {open ? (
        <ChevronDown className="h-4 w-4 shrink-0 text-neutral-500" />
      ) : (
        <ChevronRight className="h-4 w-4 shrink-0 text-neutral-500" />
      )}
      <span className="truncate">{section.title}</span>
      {section.badge && (
        <span className="shrink-0 whitespace-nowrap rounded border border-white/10 bg-[#141414] px-1.5 py-0.5 font-mono text-[10px] text-neutral-300">
          {section.badge}
        </span>
      )}
    </button>
  );
}

function ProofDisclosureRow({ section }: { section: RawProofSection }) {
  const [open, setOpen] = useState(Boolean(section.defaultOpen));

  return (
    <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#0D0D0D]">
      <div className="flex items-center justify-between gap-2 px-3 py-2.5">
        <ProofToggleHeader section={section} open={open} onToggle={() => setOpen((v) => !v)} />
        <CopyButton text={section.content} />
      </div>
      {open && (
        <div className="dark-scroll max-h-64 overflow-auto border-t border-white/[0.08] bg-black p-3">
          {isJsonLike(section.content) ? (
            <HighlightedCode code={section.content} lang="json" compact />
          ) : (
            <pre className="font-mono text-[11px] leading-relaxed text-neutral-300">
              <code>{section.content}</code>
            </pre>
          )}
        </div>
      )}
    </div>
  );
}

function ProofHeaderBadgeCard({ badge }: { badge: RawProofHeaderBadge }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5">
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{badge.label}</span>
        </div>
        {badge.detail && (
          <p className="mt-0.5 font-mono text-[11px] text-emerald-200/80">{badge.detail}</p>
        )}
      </div>
      {badge.href && (
        <a
          href={badge.href}
          target="_blank"
          rel="noreferrer"
          className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
        >
          <span>{badge.linkText ?? "Verified on Soroban"}</span>
          <ExternalLink className="h-3 w-3" />
        </a>
      )}
    </div>
  );
}

export function RawProofView({ proof }: { proof: RawProofBundle | null }) {
  if (!proof || proof.sections.length === 0) {
    return (
      <div className="space-y-3 p-4">
        {proof?.headerBadge && <ProofHeaderBadgeCard badge={proof.headerBadge} />}
        <div className="rounded-xl border border-dashed border-white/15 bg-[#0D0D0D] p-6 text-center">
          <Terminal className="mx-auto h-4 w-4 text-neutral-500" />
          <p className="mt-2 text-xs font-semibold text-neutral-200">No live proof captured yet</p>
          <p className="mt-1 text-xs leading-relaxed text-neutral-400">
            Run the live action on the left to inspect HTTP 402 headers, Stellar transaction hashes,
            Soroban contract IDs, and unsigned XDR payloads here.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3 p-4">
      {proof.headerBadge && <ProofHeaderBadgeCard badge={proof.headerBadge} />}
      <div className="rounded-xl border border-white/[0.08] bg-[#0D0D0D] px-3.5 py-2.5 text-xs text-neutral-300">
        {proof.summary}
      </div>
      <div className="space-y-2.5">
        {proof.sections.map((section) => (
          <ProofDisclosureRow key={section.id} section={section} />
        ))}
      </div>
    </div>
  );
}
