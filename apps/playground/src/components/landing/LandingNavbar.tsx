import { ArrowRight, ExternalLink, Github } from "lucide-react";
import Link from "next/link";
import { TingiLogo } from "../brand/TingiLogo";

const NAV_LINKS = [
  { href: "#how-it-works", label: "How It Works", external: false },
  { href: "#who-its-for", label: "Who It's For", external: false },
  { href: "#code", label: "5-Line Code", external: false },
  { href: "https://github.com/r-json/Tingi402", label: "GitHub", external: true },
] as const;

function NavLinksRow() {
  return (
    <nav className="hidden items-center gap-7 md:flex" aria-label="Primary">
      {NAV_LINKS.map((item) =>
        item.external ? (
          <a
            key={item.label}
            href={item.href}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-slate-950"
          >
            <Github className="h-3.5 w-3.5 text-slate-500" />
            <span>{item.label}</span>
            <ExternalLink className="h-3 w-3 text-slate-400" />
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
    <header className="sticky top-0 z-40 h-16 border-b border-slate-900/[0.08] bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-[1320px] items-center justify-between gap-4 px-5 sm:px-8">
        <Link href="/" className="shrink-0 focus:outline-none">
          <TingiLogo />
        </Link>

        <NavLinksRow />

        <Link
          href="/console"
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white shadow-[0_1px_2px_rgba(37,99,235,0.28),0_6px_16px_-6px_rgba(37,99,235,0.5)] transition hover:bg-[#1D4ED8]"
        >
          <span>Try the Live Demo</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </header>
  );
}
