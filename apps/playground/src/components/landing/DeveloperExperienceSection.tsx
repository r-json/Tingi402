"use client";

import {
  Activity,
  ArrowRight,
  Cpu,
  ExternalLink,
  Lock,
  QrCode,
  Terminal,
  Wallet,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
  buildCodeSnippet,
  getSnippetFilename,
  INSTALL_CMD,
  type SnippetTarget,
} from "@/lib/code-snippets";
import { CopyButton, DarkCodePanel, type CodeTab } from "../code/DarkCodePanel";
import { GuardTimelineBentoCard, InstantSandboxBentoCard } from "./DevExBentoCards";

const SDK_TABS: readonly CodeTab[] = [
  { id: "nextjs", label: "Next.js" },
  { id: "express", label: "Express" },
  { id: "cli", label: "CLI" },
];

const SLA_REGISTRY_URL =
  "https://stellar.expert/explorer/testnet/contract/CAO6OBG5ZYCT2PXKUUG3NGXPBNFISPC33OPXTCBDM44R7SYRUG4NFAPP";

const STELLAR_STACK = [
  {
    name: "TingiSlaRegistry",
    role: "Custom Soroban Rust SLA contract",
    icon: Cpu,
    href: SLA_REGISTRY_URL,
  },
  { name: "Stellar x402", role: "Gasless $0.01 pay-per-call (0 XLM)", icon: Zap },
  { name: "Trustless Work", role: "$1.00 crash-refund escrow", icon: Lock },
  { name: "Reflector Oracle", role: "SEP-40 live XLM & corridor FX", icon: Activity },
  { name: "Cavos & Varial", role: "0-XLM OAuth & browser wallets", icon: Wallet },
  { name: "Gaian v2", role: "PH/BR/CO/AR/TH QR + 6/6 XDR guard", icon: QrCode },
] as const;

function DarkInstallFooter() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] bg-[#0C0C0C] px-4 py-3">
      <div className="flex min-w-0 items-center gap-2.5 font-mono text-xs text-neutral-300">
        <Terminal className="h-4 w-4 shrink-0 text-[#FA5D19]" />
        <code className="truncate">{INSTALL_CMD}</code>
      </div>
      <CopyButton text={INSTALL_CMD} label="Copy install" />
    </div>
  );
}

function CodeIntroColumn() {
  return (
    <div className="lg:col-span-5">
      <div className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#FA5D19]">
        5-Line Integration
      </div>
      <h3 className="mt-2.5 text-2xl font-bold tracking-[-0.03em] text-white sm:text-3xl">
        One middleware wrapper. Zero billing boilerplate.
      </h3>
      <p className="mt-3 text-sm leading-relaxed text-neutral-400">
        Wrap your existing Next.js or Express handler with{" "}
        <code className="rounded border border-white/10 bg-[#141414] px-1.5 py-0.5 font-mono text-xs text-neutral-200">
          withTingi402
        </code>{" "}
        and deploy straight to Vercel. Switch to crash-refund escrow or CLI calls anytime.
      </p>
    </div>
  );
}

function UnclippedCodeShowcase() {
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
    <div
      id="code"
      className="mt-14 grid scroll-mt-24 grid-cols-1 items-start gap-8 lg:grid-cols-12"
    >
      <CodeIntroColumn />
      <div className="min-w-0 lg:col-span-7">
        <DarkCodePanel
          filename={getSnippetFilename("x402", target)}
          code={code}
          lang={target === "cli" ? "bash" : "ts"}
          tabs={SDK_TABS}
          activeTab={target}
          onSelectTab={(id) => setTarget(id as SnippetTarget)}
          footer={<DarkInstallFooter />}
        />
      </div>
    </div>
  );
}

function StellarStackTile({ item }: { item: (typeof STELLAR_STACK)[number] }) {
  const Icon = item.icon;
  const href = "href" in item ? item.href : undefined;
  const content = (
    <>
      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-white">
        <span className="flex items-center gap-2">
          <Icon className="h-3.5 w-3.5 shrink-0 text-[#FA5D19]" />
          <span>{item.name}</span>
        </span>
        {href && <ExternalLink className="h-3 w-3 shrink-0 text-neutral-500" />}
      </div>
      <p className="mt-1 text-[11px] text-neutral-400">{item.role}</p>
    </>
  );
  if (href) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className="block rounded-xl border border-emerald-500/25 bg-[#080808] px-3.5 py-3 transition hover:border-emerald-400/50"
      >
        {content}
      </a>
    );
  }
  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#080808] px-3.5 py-3">{content}</div>
  );
}

function PoweredByStellarStrip() {
  return (
    <div className="mt-14 border-t border-white/[0.08] pt-10">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-500">
          Under the Hood (For Judges) · Powered by Stellar
        </span>
        <a
          href={SLA_REGISTRY_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-400 transition hover:text-emerald-300"
        >
          <span>All 6 Stellar Tools Live on Testnet</span>
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {STELLAR_STACK.map((item) => (
          <StellarStackTile key={item.name} item={item} />
        ))}
      </div>
    </div>
  );
}

function DarkClosingCta() {
  return (
    <div className="relative mt-14 overflow-hidden rounded-2xl border border-white/10 bg-[#080808] p-7 sm:p-10">
      <div
        className="resend-top-sheen pointer-events-none absolute inset-x-0 top-0 h-px"
        aria-hidden
      />
      <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
        <div className="max-w-xl">
          <h3 className="text-2xl font-bold tracking-[-0.03em] text-white sm:text-3xl">
            Run ReceiptAI live in under 60 seconds.
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-neutral-400">
            Watch a customer pay $0.01 to unlock a Jollibee receipt, test an automatic $1.00 crash
            refund, and block a tampered local QR payout—with zero wallet setup.
          </p>
        </div>
        <Link
          href="/console"
          className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#FA5D19] px-6 py-3 text-sm font-semibold text-white shadow-[0_8px_28px_-8px_rgba(250,93,25,0.65)] transition hover:bg-[#E04D0E]"
        >
          <span>Open Interactive Demo</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}

export function DeveloperExperienceSection() {
  return (
    <section id="developer-experience" className="scroll-mt-20 bg-black py-24 text-white sm:py-28">
      <div className="mx-auto max-w-5xl px-5 sm:px-8">
        <div className="max-w-2xl">
          <div className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#FA5D19]">
            Developer Experience
          </div>
          <h2 className="mt-2.5 text-3xl font-bold tracking-[-0.04em] text-white sm:text-5xl">
            First-class developer experience
          </h2>
          <p className="mt-3.5 text-base leading-relaxed text-neutral-400">
            Simulate paid calls in one click, verify every escrow payout or crash refund, and audit
            every cash-out safety check before signing a single cent.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <InstantSandboxBentoCard />
          <GuardTimelineBentoCard />
        </div>

        <UnclippedCodeShowcase />
        <PoweredByStellarStrip />
        <DarkClosingCta />
      </div>
    </section>
  );
}
