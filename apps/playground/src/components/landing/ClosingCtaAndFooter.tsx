import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { TingiLogo } from "../brand/TingiLogo";

export function ClosingCtaAndFooter() {
  return (
    <footer className="border-t border-white/[0.08] bg-black text-neutral-400">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 px-5 py-8 sm:flex-row sm:px-8">
        <div className="flex flex-wrap items-center gap-3">
          <TingiLogo dark compact />
          <span className="text-xs text-neutral-500">
            Stripe for APIs — built for developers where Stripe doesn&apos;t work.
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-neutral-400">
          <a href="#how-it-works" className="transition hover:text-white">
            How It Works
          </a>
          <a href="#code" className="transition hover:text-white">
            5-Line Code
          </a>
          <Link href="/console" className="transition hover:text-white">
            Interactive Demo
          </Link>
          <a
            href="https://github.com/r-json/Tingi402"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 transition hover:text-white"
          >
            GitHub
            <ExternalLink className="h-3 w-3 text-neutral-500" />
          </a>
        </div>
      </div>
    </footer>
  );
}
