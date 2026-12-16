"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Banknote, CheckCircle2, Code2, ShieldCheck, Zap } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import {
  Step1StageVisual,
  Step2StageVisual,
  Step3StageVisual,
  StepCodeStageVisual,
} from "./StepPreviewVisuals";

type StageTabId = "step-1" | "step-2" | "step-3" | "code";

interface StageTabConfig {
  id: StageTabId;
  tabLabel: string;
  heading: string;
  description: string;
  bullets: readonly string[];
  poweredBy: string;
  ctaLabel: string;
  ctaHref: string;
  icon: typeof Zap;
  visual: ReactNode;
}

const STAGE_TABS: readonly StageTabConfig[] = [
  {
    id: "step-1",
    tabLabel: "Step 1: Earn $0.01 / Call",
    heading: "1. Charge $0.01 Per API Call",
    description:
      "Turn any API route into a paid endpoint in 5 lines. No Stripe, no subscriptions, no network fees for callers.",
    bullets: [
      "Caller hits your route and sees a clean $0.01 unlock prompt",
      "Payment settles in ~5 seconds with zero credit cards or gas fees",
      "Your API unlocks the receipt data and adds +$0.01 to your earnings",
    ],
    poweredBy: "Powered by Stellar x402 + Reflector Oracle",
    ctaLabel: "Launch Step 1 in Console",
    ctaHref: "/console?step=1",
    icon: Zap,
    visual: <Step1StageVisual />,
  },
  {
    id: "step-2",
    tabLabel: "Step 2: Auto-Refund Crashes",
    heading: "2. Auto-Refund If Your API Crashes",
    description:
      "When a client pays $1.00 for a heavy job, the money waits in a neutral vault. If your server works, you get paid. If it crashes, they get refunded automatically.",
    bullets: [
      "Inspect live on-chain provider uptime on TingiSlaRegistry before paying",
      "Healthy 200 OK completion releases +$1.00 directly to your balance",
      "Simulated 500 crash auto-refunds $1.00 and attests the SLA outcome on Soroban",
    ],
    poweredBy: "Powered by Trustless Work + TingiSlaRegistry (Soroban Rust)",
    ctaLabel: "Launch Step 2 in Console",
    ctaHref: "/console?step=2",
    icon: ShieldCheck,
    visual: <Step2StageVisual />,
  },
  {
    id: "step-3",
    tabLabel: "Step 3: Cash Out Locally",
    heading: "3. Cash Out Earnings Locally (APAC & LatAm)",
    description:
      "Convert your USDC API earnings into PHP (QRPh/GCash), BRL (PIX), COP, ARS, or THB (PromptPay) via live Gaian v2—and test how Tingi402 catches and blocks a tampered payout before signing.",
    bullets: [
      "Live Gaian v2 FX & QR parsing across APAC (PH, TH) and LatAm (BR, CO, AR)",
      "Checks 6 safety rules before your wallet ever confirms a payout",
      "Catches even a 1-character Order ID hack and blocks the transfer",
    ],
    poweredBy: "Powered by Gaian v2 (APAC & LatAm) + 6-Point Safety Check",
    ctaLabel: "Launch Step 3 in Console",
    ctaHref: "/console?step=3",
    icon: Banknote,
    visual: <Step3StageVisual />,
  },
  {
    id: "code",
    tabLabel: "5-Line Code",
    heading: "Drop Into Next.js or Express in 5 Lines",
    description:
      "Keep your existing route handler. Wrap it with withTingi402, set a USD price, and let Tingi402 handle paywalls, receipts, and crash protection.",
    bullets: [
      "Works with Next.js App Router, Express, and any HTTP client or AI agent",
      "Zero billing dashboard or webhook boilerplate to maintain",
      "Switch from $0.01 instant billing to $1.00 crash-refund escrow in 1 line",
    ],
    poweredBy: "Powered by @tingi402/middleware",
    ctaLabel: "Try Live in Console",
    ctaHref: "/console?step=1",
    icon: Code2,
    visual: <StepCodeStageVisual />,
  },
];

function SpringTabSwitcher(props: { activeId: StageTabId; onSelect: (id: StageTabId) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-1 rounded-2xl bg-neutral-200/60 p-1.5">
      {STAGE_TABS.map((tab) => {
        const active = props.activeId === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => props.onSelect(tab.id)}
            className={`relative flex-1 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition sm:text-[13px] ${
              active ? "text-[#0A0A0A]" : "text-[#52525B] hover:text-[#0A0A0A]"
            }`}
          >
            {active && (
              <motion.span
                layoutId="home-step-tab"
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-xl border border-neutral-200/80 bg-white shadow-2xs"
              />
            )}
            <span className="relative z-10">{tab.tabLabel}</span>
          </button>
        );
      })}
    </div>
  );
}

function StageDetailsColumn({ tab }: { tab: StageTabConfig }) {
  const Icon = tab.icon;
  return (
    <div className="lg:col-span-6">
      <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF3ED] text-[#FA5D19]">
        <Icon className="h-4 w-4" />
      </span>
      <h3 className="mt-4 text-xl font-bold tracking-[-0.03em] text-[#0A0A0A] sm:text-2xl">
        {tab.heading}
      </h3>
      <p className="mt-2.5 text-sm leading-relaxed text-[#52525B]">{tab.description}</p>
      <ul className="mt-5 space-y-2.5">
        {tab.bullets.map((bullet) => (
          <li key={bullet} className="flex items-start gap-2 text-xs text-[#0A0A0A] sm:text-sm">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <span>{bullet}</span>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-neutral-200 pt-4">
        <span className="rounded-full border border-neutral-200 bg-[#FAFAFA] px-2.5 py-1 text-[11px] font-medium text-[#52525B]">
          {tab.poweredBy}
        </span>
        <Link
          href={tab.ctaHref}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#FA5D19] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#E04D0E]"
        >
          <span>{tab.ctaLabel}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}

function StageContentPanel({ tab }: { tab: StageTabConfig }) {
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={tab.id}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.2 }}
        className="mt-3 grid grid-cols-1 items-center gap-7 rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-xs lg:grid-cols-12 lg:p-8"
      >
        <StageDetailsColumn tab={tab} />
        <div className="min-w-0 lg:col-span-6">{tab.visual}</div>
      </motion.div>
    </AnimatePresence>
  );
}

export function HowItWorksSection() {
  const [activeId, setActiveId] = useState<StageTabId>("step-1");
  const current = STAGE_TABS.find((t) => t.id === activeId) ?? STAGE_TABS[0]!;

  return (
    <section id="how-it-works" className="scroll-mt-24 bg-white py-20 sm:py-24">
      <div className="mx-auto max-w-5xl px-5 sm:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <div className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#FA5D19]">
            How It Works · ReceiptAI (Built in Manila)
          </div>
          <h2 className="mt-2.5 text-3xl font-bold tracking-[-0.035em] text-[#0A0A0A] sm:text-4xl">
            From 1-cent API call to local currency in 3 steps.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#52525B]">
            Follow one complete indie API business end-to-end. Click any step below to preview how
            Tingi402 earns, protects, and cashes out—then run it live.
          </p>
        </div>

        <div className="mt-10 rounded-3xl border border-neutral-200/80 bg-[#F7F7F8] p-3 md:p-4">
          <SpringTabSwitcher activeId={activeId} onSelect={setActiveId} />
          <StageContentPanel tab={current} />
        </div>
      </div>
    </section>
  );
}
