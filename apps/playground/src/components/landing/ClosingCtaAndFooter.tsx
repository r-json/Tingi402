import { ArrowRight, ExternalLink } from "lucide-react";
import Link from "next/link";
import { TingiLogo } from "../brand/TingiLogo";

function ClosingCtaBanner() {
  return (
    <section className="mx-auto max-w-[1320px] px-5 pb-16 sm:px-8 lg:pb-20">
      <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-[#0B1120] px-6 py-10 text-white shadow-float sm:px-10 sm:py-12">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[#2563EB]/25 blur-3xl"
          aria-hidden
        />
        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900 px-3 py-1 font-mono text-[11px] text-slate-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Interactive Sandbox Ready · Zero Wallet Setup
            </span>
            <h2 className="mt-4 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl">
              Try running the ReceiptAI Manila demo live in under 60 seconds.
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
              Watch a customer pay $0.01 to unlock your API, test an automatic $1.00 refund when a
              server crashes, and catch a tampered GCash payout—all live on Stellar Testnet.
            </p>
          </div>
          <Link
            href="/console"
            className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#2563EB] px-5 py-3 text-sm font-semibold text-white shadow-[0_6px_20px_-6px_rgba(37,99,235,0.65)] transition hover:bg-[#1D4ED8]"
          >
            <span>Try the 3-Step Live Demo</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}

function LandingFooter() {
  return (
    <footer className="border-t border-slate-900/[0.08] bg-white">
      <div className="mx-auto flex max-w-[1320px] flex-col items-center justify-between gap-4 px-5 py-7 sm:flex-row sm:px-8">
        <div className="flex flex-wrap items-center gap-3">
          <TingiLogo compact />
          <span className="text-xs text-slate-500">
            Stripe for APIs — built for global indie developers on Stellar.
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-slate-600">
          <a href="#how-it-works" className="transition hover:text-slate-950">
            How It Works
          </a>
          <Link href="/console" className="transition hover:text-slate-950">
            Live Demo
          </Link>
          <a
            href="https://github.com/r-json/Tingi402"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 transition hover:text-slate-950"
          >
            GitHub
            <ExternalLink className="h-3 w-3 text-slate-400" />
          </a>
        </div>
      </div>
    </footer>
  );
}

export function ClosingCtaAndFooter() {
  return (
    <>
      <ClosingCtaBanner />
      <LandingFooter />
    </>
  );
}
