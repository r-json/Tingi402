import { ArrowRight, ExternalLink, Github } from "lucide-react";
import Link from "next/link";
import { TingiLogo } from "../brand/TingiLogo";

const NAV_LINKS = [
  { href: "#workflows", label: "Workflows", external: false },
  { href: "#architecture", label: "Architecture", external: false },
  { href: "#sdk", label: "SDK", external: false },
  { href: "https://github.com/r-json/Tingi402/tree/main/docs", label: "Docs", external: true },
] as const;

function CenterNavLinks() {
  return (
    <nav className="hidden items-center gap-7 md:flex" aria-label="Primary">
      {NAV_LINKS.map((item) =>
        item.external ? (
          <a
            key={item.label}
            href={item.href}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-sm font-medium text-slate-600 transition hover:text-slate-950"
          >
            {item.label}
            <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
          </a>
        ) : (
          <a
            key={item.label}
            href={item.href}
            className="text-sm font-medium text-slate-600 transition hover:text-slate-950"
          >
            {item.label}
          </a>
        )
      )}
    </nav>
  );
}

export function LandingNavbar() {
  return (
    <header className="sticky top-0 z-40 h-16 border-b border-slate-900/[0.08] bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-4 px-5 sm:px-8">
        <Link href="/" className="shrink-0 focus:outline-none">
          <TingiLogo showTestnetPill />
        </Link>

        <CenterNavLinks />

        <div className="flex shrink-0 items-center gap-2.5">
          <a
            href="https://github.com/r-json/Tingi402"
            target="_blank"
            rel="noreferrer"
            aria-label="View Tingi402 on GitHub"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-900/[0.08] bg-white text-slate-700 shadow-xs transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-950"
          >
            <Github className="h-4 w-4" />
          </a>
          <Link
            href="/console"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white shadow-[0_1px_2px_rgba(37,99,235,0.25),0_6px_16px_-6px_rgba(37,99,235,0.45)] transition hover:bg-[#1D4ED8]"
          >
            Launch Console
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </header>
  );
}
