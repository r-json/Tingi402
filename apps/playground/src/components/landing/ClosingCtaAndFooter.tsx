import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { TingiLogo } from "../brand/TingiLogo";

const EXTERNAL_FOOTER_LINKS = [
  {
    href: "https://stellar.expert/explorer/testnet/contract/CAO6OBG5ZYCT2PXKUUG3NGXPBNFISPC33OPXTCBDM44R7SYRUG4NFAPP",
    label: "Soroban Contract",
  },
  { href: "https://youtu.be/WSNA2tZLyKk", label: "2-Min Demo" },
  { href: "https://github.com/r-json/Tingi402", label: "GitHub" },
] as const;

function FooterLinks() {
  return (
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
      {EXTERNAL_FOOTER_LINKS.map((item) => (
        <a
          key={item.label}
          href={item.href}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 transition hover:text-white"
        >
          {item.label}
          <ExternalLink className="h-3 w-3 text-neutral-500" />
        </a>
      ))}
    </div>
  );
}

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
        <FooterLinks />
      </div>
    </footer>
  );
}
