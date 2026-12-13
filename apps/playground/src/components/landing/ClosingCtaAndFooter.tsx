import { ArrowRight, ExternalLink } from "lucide-react";
import Link from "next/link";
import { TingiLogo } from "../brand/TingiLogo";

function ClosingCtaBanner() {
  return (
    <section className="mx-auto max-w-[1280px] px-5 pb-16 sm:px-8 lg:pb-20">
      <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 px-6 py-10 text-white shadow-float sm:px-10 sm:py-12">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[#2563EB]/20 blur-3xl"
          aria-hidden
        />
        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900 px-3 py-1 font-mono text-[11px] text-slate-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Pre-funded Testnet Sandbox · Ready Now
            </span>
            <h2 className="mt-4 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl">
              Test real Stellar Testnet settlements in 30 seconds — no wallet setup required.
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
              Execute gasless $0.01 x402 API calls, trigger a $1.00 Trustless Work crash refund, and
              run the 6-point Gaian QRPh tamper firewall straight from your browser.
            </p>
          </div>
          <Link
            href="/console"
            className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#2563EB] px-5 py-3 text-sm font-semibold text-white shadow-[0_6px_20px_-6px_rgba(37,99,235,0.65)] transition hover:bg-[#1D4ED8]"
          >
            Open Interactive Console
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
      <div className="mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-4 px-5 py-7 sm:flex-row sm:px-8">
        <div className="flex items-center gap-3">
          <TingiLogo compact />
          <span className="text-xs text-slate-500">
            Built for Build Your Bridge: Stellar Hackathon
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-slate-600">
          <Link href="/console" className="transition hover:text-slate-950">
            Console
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
          <a
            href="https://github.com/r-json/Tingi402/tree/main/docs"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 transition hover:text-slate-950"
          >
            Docs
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
