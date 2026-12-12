"use client";

import { Check, Code2, Copy, Terminal } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { buildCodeSnippet, type SnippetMode, type SnippetTarget } from "@/lib/code-snippets";

export type { SnippetMode };

interface CodeSnippetPanelProps {
  mode: SnippetMode;
  priceUsd: string;
  payTo: string;
  network: string;
  slaTimeoutMs?: number;
}

const TARGET_TABS: ReadonlyArray<readonly [SnippetTarget, string]> = [
  ["nextjs", "Next.js App Router"],
  ["express", "Express"],
  ["cli", "CLI"],
];

function SnippetHeader({ copied, onCopy }: { copied: boolean; onCopy: () => void }) {
  return (
    <div className="flex items-center justify-between border-b border-zinc-800/80 px-4 py-3">
      <div className="flex items-center gap-2">
        <Code2 className="h-4 w-4 text-emerald-400" />
        <h2 className="text-sm font-semibold text-zinc-100">5-Line SDK Integration</h2>
      </div>
      <button
        type="button"
        onClick={onCopy}
        className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700/80 bg-zinc-900 px-2.5 py-1 text-xs font-medium text-zinc-200 transition hover:border-emerald-500/40 hover:text-emerald-300"
      >
        {copied ? (
          <Check className="h-3.5 w-3.5 text-emerald-400" />
        ) : (
          <Copy className="h-3.5 w-3.5" />
        )}
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}

function SnippetTargetBar({
  target,
  onSelect,
}: {
  target: SnippetTarget;
  onSelect: (next: SnippetTarget) => void;
}) {
  return (
    <div className="flex items-center gap-1 border-b border-zinc-800/80 bg-zinc-950/50 px-3 py-2">
      {TARGET_TABS.map(([id, label]) => (
        <button
          key={id}
          type="button"
          onClick={() => onSelect(id)}
          className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
            target === id ? "bg-zinc-800 text-white shadow-sm" : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function SnippetFooter({
  mode,
  priceUsd,
  payTo,
}: {
  mode: SnippetMode;
  priceUsd: string;
  payTo: string;
}) {
  const effectivePayTo = payTo || "process.env.TINGI402_PAY_TO!";
  const compactPayTo =
    effectivePayTo.length > 16
      ? `${effectivePayTo.slice(0, 6)}...${effectivePayTo.slice(-4)}`
      : effectivePayTo;

  return (
    <div className="border-t border-zinc-800/80 bg-zinc-950/70 px-4 py-3">
      <div className="flex items-center gap-2 text-[11px] font-medium text-zinc-400">
        <Terminal className="h-3.5 w-3.5 text-zinc-500" />
        <span>Install SDK</span>
      </div>
      <div className="mt-1.5 rounded-md border border-zinc-800 bg-[#09090b] px-3 py-2 font-mono text-[11px] text-emerald-300">
        pnpm add @tingi402/middleware @x402/stellar @x402/core
      </div>
      <p className="mt-2 text-[11px] text-zinc-500">
        Mirrors active Playground config:{" "}
        <span className="font-mono text-zinc-300">mode=&quot;{mode}&quot;</span> ·{" "}
        <span className="font-mono text-zinc-300">${priceUsd} USDC</span> ·{" "}
        <span className="font-mono text-zinc-300">{compactPayTo}</span>
      </p>
    </div>
  );
}

export function CodeSnippetPanel({
  mode,
  priceUsd,
  payTo,
  network,
  slaTimeoutMs = 15_000,
}: CodeSnippetPanelProps) {
  const [target, setTarget] = useState<SnippetTarget>("nextjs");
  const [copied, setCopied] = useState(false);

  const snippet = useMemo(
    () => buildCodeSnippet({ mode, target, priceUsd, payTo, network, slaTimeoutMs }),
    [mode, network, payTo, priceUsd, slaTimeoutMs, target]
  );

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  }, [snippet]);

  return (
    <aside className="flex flex-col overflow-hidden rounded-xl border border-zinc-800/90 bg-[#111114]">
      <SnippetHeader copied={copied} onCopy={handleCopy} />
      <SnippetTargetBar target={target} onSelect={setTarget} />
      <div className="relative flex-1 overflow-x-auto bg-[#0c0c0f] p-4">
        <pre className="font-mono text-xs leading-relaxed text-zinc-200">
          <code>{snippet}</code>
        </pre>
      </div>
      <SnippetFooter mode={mode} priceUsd={priceUsd} payTo={payTo} />
    </aside>
  );
}
