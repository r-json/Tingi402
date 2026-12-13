"use client";

import { CheckCircle2, Terminal } from "lucide-react";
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

const SDK_HIGHLIGHTS = [
  "Wrap any route in 5 lines—no billing dashboard or webhook boilerplate",
  "Switch from instant $0.01 billing to $1.00 crash-refund escrow with one line",
  "100% TypeScript—deploys cleanly on Vercel with zero background servers",
] as const;

function InstallBar() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1E293B] bg-[#0F172A]/90 px-4 py-3">
      <div className="flex min-w-0 items-center gap-2.5 font-mono text-xs text-slate-300">
        <Terminal className="h-4 w-4 shrink-0 text-[#3B82F6]" />
        <code className="truncate">{INSTALL_CMD}</code>
      </div>
      <CopyButton text={INSTALL_CMD} label="Copy Install" />
    </div>
  );
}

function CodeCopyColumn() {
  return (
    <div className="lg:col-span-5">
      <div className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#2563EB]">
        5-Line Integration
      </div>
      <h2 className="mt-2.5 text-3xl font-semibold tracking-[-0.03em] text-slate-950">
        Turn any API route into a paid endpoint in 5 lines.
      </h2>
      <p className="mt-3 text-sm leading-relaxed text-slate-600">
        Keep your existing Next.js or Express handler. Wrap it with{" "}
        <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-900">
          withTingi402
        </code>{" "}
        and set a price in USD—Tingi402 handles the payment prompt, verification, and receipt.
      </p>
      <ul className="mt-6 space-y-2.5 text-sm text-slate-600">
        {SDK_HIGHLIGHTS.map((item) => (
          <li key={item} className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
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
    <section id="code" className="border-t border-slate-900/[0.07] bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
          <CodeCopyColumn />
          <div className="lg:col-span-7">
            <DarkCodePanel
              filename={getSnippetFilename("x402", target)}
              code={code}
              lang={target === "cli" ? "bash" : "ts"}
              tabs={SDK_TABS}
              activeTab={target}
              onSelectTab={(id) => setTarget(id as SnippetTarget)}
              footer={<InstallBar />}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
