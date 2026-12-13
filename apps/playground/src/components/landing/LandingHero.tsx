import { ArrowRight, Code2 } from "lucide-react";
import Link from "next/link";
import { HeroVisualSplit } from "./HeroVisualSplit";

function HeroEyebrow() {
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-slate-900/[0.08] bg-white px-3.5 py-1 text-xs font-medium text-slate-700 shadow-2xs">
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
      </span>
      <span>Live on Stellar Testnet · Built for Global Indie Devs</span>
    </div>
  );
}

function HeroCtaRow() {
  return (
    <div className="mt-7 flex flex-wrap items-center gap-3">
      <Link
        href="/console"
        className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#2563EB] px-5 py-3 text-sm font-semibold text-white shadow-[0_1px_2px_rgba(37,99,235,0.28),0_10px_24px_-8px_rgba(37,99,235,0.5)] transition hover:bg-[#1D4ED8]"
      >
        <span>Try the 3-Step Live Demo</span>
        <ArrowRight className="h-4 w-4" />
      </Link>
      <a
        href="#code"
        className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-900/[0.1] bg-white px-5 py-3 text-sm font-semibold text-slate-800 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50"
      >
        <Code2 className="h-4 w-4 text-slate-500" />
        <span>See the 5-Line Code</span>
      </a>
    </div>
  );
}

function TingiMeaningNote() {
  return (
    <div className="mt-7 max-w-xl rounded-xl border border-slate-900/[0.07] bg-white/85 px-4 py-3 text-xs leading-relaxed text-slate-600 shadow-2xs">
      <span className="font-semibold text-slate-900">Why &ldquo;Tingi402&rdquo;?</span> In the
      Philippines, <span className="italic text-slate-800">tingi</span> means buying only the exact
      small amount you need instead of a whole bottle. Tingi402 brings{" "}
      <span className="italic text-slate-800">tingi</span> pricing ($0.01 per request) to APIs over
      HTTP <code className="font-mono text-slate-900">402</code>.
    </div>
  );
}

export function LandingHero() {
  return (
    <section className="bg-hero-wash relative overflow-hidden border-b border-slate-900/[0.07]">
      <div className="bg-arch-grid pointer-events-none absolute inset-0" aria-hidden />
      <div className="relative mx-auto max-w-[1320px] px-5 pb-16 pt-12 sm:px-8 lg:pb-20 lg:pt-16">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-6">
            <HeroEyebrow />
            <h1 className="mt-5 text-4xl font-semibold leading-[1.06] tracking-[-0.035em] text-slate-950 sm:text-5xl">
              Get paid <span className="text-[#2563EB]">$0.01</span> every time someone calls your
              API.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-[17px]">
              Stripe doesn&apos;t support every country—and nobody wants a $20 subscription just to
              try your API. Wrap your route in 5 lines of code to earn per request, auto-refund
              crashed jobs, and cash out to local QR rails.
            </p>
            <HeroCtaRow />
            <TingiMeaningNote />
          </div>

          <div className="lg:col-span-6">
            <HeroVisualSplit />
          </div>
        </div>
      </div>
    </section>
  );
}
