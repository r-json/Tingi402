"use client";

import { Check, Copy, Terminal } from "lucide-react";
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
  ["nextjs", "Next.js"],
  ["express", "Express"],
  ["cli", "CLI"],
];

function CopySnippetButton({ copied, onCopy }: { copied: boolean; onCopy: () => void }) {
  return (
    <button
      type="button"
      onClick={onCopy}
      className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-emerald-600" />
      ) : (
        <Copy className="h-3.5 w-3.5 text-slate-500" />
      )}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

function SnippetTargetBar(props: {
  target: SnippetTarget;
  copied: boolean;
  onSelect: (next: SnippetTarget) => void;
  onCopy: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-3.5 py-2">
      <div className="flex items-center gap-1">
        {TARGET_TABS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => props.onSelect(id)}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
              props.target === id
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <CopySnippetButton copied={props.copied} onCopy={props.onCopy} />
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
    <div className="border-t border-slate-200 bg-slate-50/70 px-4 py-3">
      <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
        <Terminal className="h-3.5 w-3.5 text-slate-400" />
        <span>Install Middleware</span>
      </div>
      <div className="mt-1.5 overflow-x-auto rounded-md border border-slate-200 bg-white px-3 py-2 font-mono text-[11px] text-slate-800">
        pnpm add @tingi402/middleware @x402/stellar @x402/core
      </div>
      <p className="mt-2 font-mono text-[11px] text-slate-500">
        mode=&quot;{mode}&quot; · ${priceUsd} USDC · {compactPayTo}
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
    <div className="flex flex-col">
      <SnippetTargetBar
        target={target}
        copied={copied}
        onSelect={setTarget}
        onCopy={() => void handleCopy()}
      />
      <div className="overflow-x-auto bg-slate-50/90 p-4">
        <pre className="font-mono text-xs leading-relaxed text-slate-800">
          <code>{snippet}</code>
        </pre>
      </div>
      <SnippetFooter mode={mode} priceUsd={priceUsd} payTo={payTo} />
    </div>
  );
}
