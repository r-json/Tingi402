import { ArrowRight, Github } from "lucide-react";
import Link from "next/link";
import { TingiLogo } from "../brand/TingiLogo";

const NAV_LINKS = [
  { href: "#how-it-works", label: "How It Works" },
  { href: "#who-its-for", label: "Who It's For" },
  { href: "#developer-experience", label: "Developer Experience" },
  { href: "#code", label: "5-Line Code" },
] as const;

function TopAnnouncementBar() {
  return (
    <div className="flex h-9 items-center justify-center bg-black px-4 text-xs text-neutral-300">
      <div className="flex max-w-5xl items-center gap-3 overflow-hidden">
        <span className="truncate">
          <strong className="font-semibold text-white">Stripe for APIs</strong> · Charge $0.01 per
          call without a US LLC or credit cards
        </span>
        <span className="hidden text-neutral-600 sm:inline" aria-hidden>
          |
        </span>
        <Link
          href="/console"
          className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap font-medium text-[#FA5D19] transition hover:text-[#FF854F]"
        >
          <span>Try Interactive Demo</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}

function CenterNavLinks() {
  return (
    <nav className="hidden items-center gap-6 md:flex" aria-label="Primary">
      {NAV_LINKS.map((item) => (
        <a
          key={item.label}
          href={item.href}
          className="whitespace-nowrap text-[13px] font-medium text-[#52525B] transition hover:text-[#0A0A0A]"
        >
          {item.label}
        </a>
      ))}
    </nav>
  );
}

function RightNavActions() {
  return (
    <div className="flex shrink-0 items-center gap-2">
      <a
        href="https://github.com/r-json/Tingi402"
        target="_blank"
        rel="noreferrer"
        className="hidden items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-medium text-[#52525B] transition hover:bg-neutral-100 hover:text-[#0A0A0A] sm:inline-flex"
      >
        <Github className="h-3.5 w-3.5" />
        <span>GitHub</span>
      </a>
      <Link
        href="/console"
        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#0A0A0A] px-4 py-1.5 text-[13px] font-semibold text-white transition hover:bg-neutral-800"
      >
        <span>Try Live Demo</span>
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}

export function LandingNavbar() {
  return (
    <>
      <TopAnnouncementBar />
      <div className="sticky top-4 z-50 px-4 pt-4">
        <header className="shadow-nav-pill mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 rounded-2xl border border-neutral-200/80 bg-white/85 px-4 backdrop-blur-md sm:px-5">
          <Link href="/" className="shrink-0 focus:outline-none">
            <TingiLogo compact />
          </Link>
          <CenterNavLinks />
          <RightNavActions />
        </header>
      </div>
    </>
  );
}
