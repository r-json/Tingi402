import { ArrowRight, Code2 } from "lucide-react";
import Link from "next/link";
import { HeroCodeShowcase } from "./HeroCodeShowcase";

const CREDIBILITY_METRICS = [
  "0 XLM Buyer Gas",
  "~5s Finality",
  "39/39 Tests Passing",
  "100% TypeScript",
] as const;

function HeroEyebrowBadge() {
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-slate-900/[0.08] bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-xs">
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
      </span>
      <span>Live on Stellar Testnet · 5 Audited Ecosystem Tools</span>
    </div>
  );
}

function HeroActionRow() {
  return (
    <div className="mt-7 flex flex-wrap items-center gap-3">
      <Link
        href="/console"
        className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#2563EB] px-5 py-3 text-sm font-semibold text-white shadow-[0_1px_2px_rgba(37,99,235,0.28),0_10px_24px_-8px_rgba(37,99,235,0.5)] transition hover:bg-[#1D4ED8]"
      >
        Launch Live Console
        <ArrowRight className="h-4 w-4" />
      </Link>
      <a
        href="#sdk"
        className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-900/[0.1] bg-white px-5 py-3 text-sm font-semibold text-slate-800 shadow-xs transition hover:border-slate-300 hover:bg-slate-50"
      >
        <Code2 className="h-4 w-4 text-slate-500" />
        Explore 5-Line SDK
      </a>
    </div>
  );
}

function CredibilityMetricStrip() {
  return (
    <div className="mt-8 flex flex-wrap items-center gap-2">
      {CREDIBILITY_METRICS.map((metric) => (
        <span
          key={metric}
          className="whitespace-nowrap rounded-md border border-slate-900/[0.07] bg-white/80 px-2.5 py-1 font-mono text-[11px] font-medium tabular-nums text-slate-600"
        >
          {metric}
        </span>
      ))}
    </div>
  );
}

export function LandingHero() {
  return (
    <section className="bg-hero-wash relative overflow-hidden border-b border-slate-900/[0.07]">
      <div className="bg-dot-grid pointer-events-none absolute inset-0 opacity-45" aria-hidden />
      <div className="relative mx-auto max-w-[1280px] px-5 pb-14 pt-10 sm:px-8 lg:pb-20 lg:pt-14">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-6">
            <HeroEyebrowBadge />
            <h1 className="mt-5 text-4xl font-semibold leading-[1.06] tracking-[-0.035em] text-slate-950 sm:text-5xl">
              Pay-per-call API billing &amp; SLA escrow{" "}
              <span className="text-[#2563EB]">on Stellar.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-[17px]">
              Inspired by Philippine <span className="font-medium text-slate-900">tingi</span>{" "}
              micro-retail—charge $0.01 per HTTP request with zero buyer gas, protect async jobs
              with Soroban escrow, and cash out to QRPh without Stripe or blind-signing.
            </p>
            <HeroActionRow />
            <CredibilityMetricStrip />
          </div>

          <div className="lg:col-span-6">
            <HeroCodeShowcase />
          </div>
        </div>
      </div>
    </section>
  );
}
