"use client";

import { motion } from "framer-motion";
import { ArrowRight, Check, Copy, Terminal } from "lucide-react";
import { INSTALL_CMD } from "@/lib/code-snippets";
import { useCopyText } from "../code/DarkCodePanel";
import { BlueprintHeroGrid } from "./BlueprintHeroGrid";
import { HeroTryItCard } from "./HeroTryItCard";

function TingiStoryPill() {
  return (
    <a
      href="#why-it-exists"
      className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-3.5 py-1 text-xs font-medium text-[#52525B] shadow-2xs transition hover:border-neutral-300 hover:text-[#0A0A0A]"
    >
      <span className="h-1.5 w-1.5 rounded-full bg-[#FA5D19]" />
      <span>
        Inspired by Philippine <em className="font-medium not-italic text-[#0A0A0A]">tingi</em> ·
        Pay only for what you use
      </span>
      <ArrowRight className="h-3.5 w-3.5 text-neutral-400" />
    </a>
  );
}

function CopyInstallPill() {
  const { copied, copy } = useCopyText(INSTALL_CMD);
  return (
    <div className="mx-auto mt-6 inline-flex max-w-full items-center gap-3 rounded-full border border-neutral-200 bg-white p-1.5 pl-4 shadow-sm">
      <Terminal className="h-3.5 w-3.5 shrink-0 text-[#FA5D19]" />
      <code className="truncate font-mono text-xs text-[#0A0A0A] sm:text-[13px]">
        {INSTALL_CMD}
      </code>
      <button
        type="button"
        onClick={() => void copy()}
        className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#0A0A0A] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-neutral-800"
      >
        {copied ? (
          <Check className="h-3.5 w-3.5 text-emerald-400" />
        ) : (
          <Copy className="h-3.5 w-3.5 text-neutral-300" />
        )}
        <span>{copied ? "Copied" : "Copy install"}</span>
      </button>
    </div>
  );
}

export function LandingHero() {
  return (
    <section className="relative overflow-hidden border-b border-dashed border-neutral-200 bg-white">
      <BlueprintHeroGrid />
      <div className="relative mx-auto max-w-5xl px-5 pb-16 pt-12 text-center sm:px-8 sm:pb-20 sm:pt-14">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <TingiStoryPill />
          <h1 className="mx-auto mt-5 max-w-3xl text-4xl font-bold leading-[1.05] tracking-[-0.04em] text-[#0A0A0A] sm:text-5xl md:text-6xl">
            Get paid <span className="tabular-nums">$0.01</span> every time someone calls your{" "}
            <span className="text-[#FA5D19]">API</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[#52525B] sm:text-[17px]">
            Built for developers in countries where Stripe doesn&apos;t work. Add a 5-line paywall
            to any API, auto-refund crashed jobs, and cash out via local QR rails (QRPh, PIX,
            PromptPay).
          </p>
          <CopyInstallPill />
        </motion.div>
        <HeroTryItCard />
      </div>
    </section>
  );
}
