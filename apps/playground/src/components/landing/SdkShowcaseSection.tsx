"use client";

import { Terminal } from "lucide-react";
import { useState } from "react";
import {
  buildCodeSnippet,
  getSnippetFilename,
  INSTALL_CMD,
  type SnippetTarget,
} from "@/lib/code-snippets";
import { CopyButton, DarkCodePanel, type CodeTab } from "../code/DarkCodePanel";

const SDK_TABS: readonly CodeTab[] = [
  { id: "nextjs", label: "Next.js" },
  { id: "express", label: "Express" },
  { id: "cli", label: "CLI" },
];

function InstallCommandBar() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1E293B] bg-[#0F172A]/85 px-4 py-3">
      <div className="flex min-w-0 items-center gap-2.5 font-mono text-xs text-slate-300">
        <Terminal className="h-4 w-4 shrink-0 text-[#3B82F6]" />
        <code className="truncate">{INSTALL_CMD}</code>
      </div>
      <CopyButton text={INSTALL_CMD} label="Copy Install" />
    </div>
  );
}

function SdkCopyColumn() {
  return (
    <div className="lg:col-span-4">
      <div className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#2563EB]">
        Developer Experience
      </div>
      <h2 className="mt-2.5 text-3xl font-semibold tracking-[-0.03em] text-slate-950">
        Drop-in middleware for Next.js, Express, and CLI.
      </h2>
      <p className="mt-3 text-sm leading-relaxed text-slate-600">
        Wrap any route handler with <code className="font-mono text-slate-900">withTingi402</code>.
        Switch between instant <code className="font-mono text-slate-900">x402</code> billing and{" "}
        <code className="font-mono text-slate-900">sla-escrow</code> protection by changing a single
        field.
      </p>
      <div className="mt-5 space-y-2 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-[#2563EB]" />
          Strict TypeScript types &amp; Zod config validation
        </div>
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Verified Stellar Expert links in every response context
        </div>
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
          Zero background daemons — deploys cleanly on Vercel
        </div>
      </div>
    </div>
  );
}

export function SdkShowcaseSection() {
  const [target, setTarget] = useState<SnippetTarget>("nextjs");
  const code = buildCodeSnippet({
    mode: "x402",
    target,
    priceUsd: "0.01",
    payTo: "",
    network: "stellar:testnet",
    slaTimeoutMs: 15_000,
  });

  return (
    <section id="sdk" className="mx-auto max-w-[1280px] px-5 py-16 sm:px-8 lg:py-20">
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <SdkCopyColumn />
        <div className="lg:col-span-8">
          <DarkCodePanel
            filename={getSnippetFilename("x402", target)}
            code={code}
            lang={target === "cli" ? "bash" : "ts"}
            tabs={SDK_TABS}
            activeTab={target}
            onSelectTab={(id) => setTarget(id as SnippetTarget)}
            footer={<InstallCommandBar />}
          />
        </div>
      </div>
    </section>
  );
}
