"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Banknote, ShieldCheck, Zap } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

interface HeroScenario {
  step: 1 | 2 | 3;
  pillLabel: string;
  endpointLabel: string;
  detail: string;
  priceBadge: string;
  outcomeLine: string;
  icon: typeof Zap;
}

const HERO_SCENARIOS: readonly HeroScenario[] = [
  {
    step: 1,
    pillLabel: "1. Earn $0.01 / Call",
    endpointLabel: "Demo API: POST /api/scan-receipt",
    detail: "Jollibee BGC Receipt · Price: $0.01 (≈ ₱0.64)",
    priceBadge: "+$0.01 / call",
    outcomeLine: "Locked ($0.01) -> Paid in ~5s -> Receipt unlocked & you earn +$0.01",
    icon: Zap,
  },
  {
    step: 2,
    pillLabel: "2. Auto-Refund Crashes",
    endpointLabel: "Demo API: POST /api/batch-ocr",
    detail: "PH-BIR-Q4-Receipts-Batch · Safe Vault: $1.00",
    priceBadge: "$1.00 protected",
    outcomeLine: "200 OK pays you +$1.00 · 500 Server Crash auto-refunds $1.00 to caller",
    icon: ShieldCheck,
  },
  {
    step: 3,
    pillLabel: "3. Cash Out Locally",
    endpointLabel: "Demo Payout: QRPh · PIX · PromptPay",
    detail: "PH · BR · CO · AR · TH · Live Gaian v2 FX & QR verification",
    priceBadge: "6 safety checks",
    outcomeLine: "Inspects 6 rules before confirming — blocks tampered Order IDs",
    icon: Banknote,
  },
];

function ScenarioPreviewBar({ scenario }: { scenario: HeroScenario }) {
  const Icon = scenario.icon;
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={scenario.step}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -4 }}
        transition={{ duration: 0.18 }}
        className="rounded-xl border border-neutral-200/80 bg-[#FAFAFA] px-4 py-3 text-left"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#FFF3ED] text-[#FA5D19]">
              <Icon className="h-3.5 w-3.5" />
            </span>
            <span className="truncate font-mono text-xs font-semibold text-[#0A0A0A]">
              {scenario.endpointLabel}
            </span>
          </div>
          <span className="whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-emerald-700">
            {scenario.priceBadge}
          </span>
        </div>
        <div className="mt-1.5 text-xs font-medium text-[#0A0A0A]">{scenario.detail}</div>
        <div className="mt-1 text-[11px] text-[#52525B]">{scenario.outcomeLine}</div>
      </motion.div>
    </AnimatePresence>
  );
}

function ScenarioSelectorPills(props: {
  activeStep: 1 | 2 | 3;
  onSelect: (step: 1 | 2 | 3) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[#F4F4F5] p-1">
      {HERO_SCENARIOS.map((item) => {
        const active = props.activeStep === item.step;
        return (
          <button
            key={item.step}
            type="button"
            onClick={() => props.onSelect(item.step)}
            className={`relative whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              active ? "text-[#0A0A0A]" : "text-[#52525B] hover:text-[#0A0A0A]"
            }`}
          >
            {active && (
              <motion.span
                layoutId="hero-scenario-pill"
                transition={{ type: "spring", stiffness: 460, damping: 34 }}
                className="absolute inset-0 rounded-lg border border-neutral-200/80 bg-white shadow-2xs"
              />
            )}
            <span className="relative z-10">{item.pillLabel}</span>
          </button>
        );
      })}
    </div>
  );
}

export function HeroTryItCard() {
  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(1);
  const current = HERO_SCENARIOS.find((s) => s.step === activeStep) ?? HERO_SCENARIOS[0]!;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: 0.14 }}
      className="shadow-hero-card mx-auto mt-8 max-w-2xl rounded-2xl border border-neutral-200 bg-white p-3.5"
    >
      <ScenarioPreviewBar scenario={current} />
      <div className="mt-3 flex flex-col items-stretch justify-between gap-2.5 sm:flex-row sm:items-center">
        <ScenarioSelectorPills activeStep={activeStep} onSelect={setActiveStep} />
        <Link
          href={`/console?step=${activeStep}`}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#FA5D19] px-4 py-2 text-xs font-semibold text-white shadow-[0_1px_2px_rgba(250,93,25,0.35),0_8px_20px_-6px_rgba(250,93,25,0.55)] transition hover:bg-[#E04D0E]"
        >
          <span>Try Live</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </motion.div>
  );
}
