"use client";

import { Terminal } from "lucide-react";
import { useMemo, useState } from "react";
import {
  buildCodeSnippet,
  getSnippetFilename,
  INSTALL_CMD,
  type SnippetMode,
  type SnippetTarget,
} from "@/lib/code-snippets";
import { CopyButton, DarkCodePanel, type CodeTab } from "./code/DarkCodePanel";

export type { SnippetMode };

interface CodeSnippetPanelProps {
  mode: SnippetMode;
  priceUsd: string;
  payTo: string;
  network: string;
  slaTimeoutMs?: number;
}

const TARGET_TABS: readonly CodeTab[] = [
  { id: "nextjs", label: "Next.js" },
  { id: "express", label: "Express" },
  { id: "cli", label: "CLI" },
];

function DarkSnippetFooter({
  mode,
  priceUsd,
  payTo,
}: {
  mode: SnippetMode;
  priceUsd: string;
  payTo: string;
}) {
  const compactPayTo =
    payTo.length > 16 ? `${payTo.slice(0, 6)}...${payTo.slice(-4)}` : "env.TINGI402_PAY_TO";

  return (
    <div className="border-t border-white/[0.08] bg-[#0C0C0C] px-4 py-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2 text-[11px] font-medium text-neutral-400">
          <Terminal className="h-3.5 w-3.5 shrink-0 text-[#FA5D19]" />
          <span className="truncate font-mono text-neutral-200">{INSTALL_CMD}</span>
        </div>
        <CopyButton text={INSTALL_CMD} />
      </div>
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-2 font-mono text-[11px] text-neutral-500">
        <span className="whitespace-nowrap tabular-nums">
          mode=&quot;{mode}&quot; · ${priceUsd} USDC
        </span>
        <span className="whitespace-nowrap text-neutral-500">payTo: {compactPayTo}</span>
      </div>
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

  const snippet = useMemo(
    () => buildCodeSnippet({ mode, target, priceUsd, payTo, network, slaTimeoutMs }),
    [mode, network, payTo, priceUsd, slaTimeoutMs, target]
  );

  return (
    <DarkCodePanel
      embedded
      filename={getSnippetFilename(mode, target)}
      code={snippet}
      lang={target === "cli" ? "bash" : "ts"}
      tabs={TARGET_TABS}
      activeTab={target}
      onSelectTab={(id) => setTarget(id as SnippetTarget)}
      footer={<DarkSnippetFooter mode={mode} priceUsd={priceUsd} payTo={payTo} />}
    />
  );
}
