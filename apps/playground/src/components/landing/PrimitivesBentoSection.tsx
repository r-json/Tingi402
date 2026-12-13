import { ArrowUpRight, Lock, QrCode, Zap } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { CashoutMiniDiagram, SlaEscrowMiniDiagram, X402MiniDiagram } from "./BentoVisuals";

interface BentoCardItem {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  href: string;
  cta: string;
  icon: typeof Zap;
  visual: ReactNode;
}

const BENTO_CARDS: readonly BentoCardItem[] = [
  {
    id: "x402",
    eyebrow: 'mode: "x402"',
    title: "Pay-Per-Call x402",
    description:
      "Return HTTP 402 automatically and settle $0.01 USDC per request in ~5s with OpenZeppelin gas sponsorship.",
    href: "/console?tab=x402",
    cta: "Try Live $0.01 Settlement",
    icon: Zap,
    visual: <X402MiniDiagram />,
  },
  {
    id: "sla",
    eyebrow: 'mode: "sla-escrow"',
    title: "Crash-Proof SLA Escrow",
    description:
      "Lock $1.00 USDC in Trustless Work Soroban escrow for heavy async jobs—release on SHA-256 proof or refund on 500.",
    href: "/console?tab=sla",
    cta: "Test Release vs. Refund",
    icon: Lock,
    visual: <SlaEscrowMiniDiagram />,
  },
  {
    id: "cashout",
    eyebrow: "tingi402 cashout",
    title: "QRPh Cash-Out Firewall",
    description:
      "Sweep USDC earnings to Philippine QRPh / GCash via Gaian v2 while blocking blind-signing and mutated memos.",
    href: "/console?tab=cashout",
    cta: "Run 6-Point XDR Audit",
    icon: QrCode,
    visual: <CashoutMiniDiagram />,
  },
];

function BentoCard({ card }: { card: BentoCardItem }) {
  const Icon = card.icon;
  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-slate-900/[0.08] bg-white p-6 shadow-card transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-card-hover">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-blue-200/70 bg-[#EFF6FF] text-[#2563EB]">
            <Icon className="h-4 w-4" />
          </span>
          <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-600">
            {card.eyebrow}
          </span>
        </div>

        <h3 className="mt-4 text-lg font-semibold tracking-[-0.02em] text-slate-950">
          {card.title}
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{card.description}</p>

        <div className="mt-5">{card.visual}</div>
      </div>

      <Link
        href={card.href}
        className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] transition group-hover:text-[#1D4ED8]"
      >
        <span>{card.cta}</span>
        <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </Link>
    </article>
  );
}

export function PrimitivesBentoSection() {
  return (
    <section id="workflows" className="mx-auto max-w-[1280px] px-5 py-16 sm:px-8 lg:py-20">
      <div className="max-w-2xl">
        <div className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#2563EB]">
          Three Primitives, One 5-Line Middleware
        </div>
        <h2 className="mt-2.5 text-3xl font-semibold tracking-[-0.03em] text-slate-950 sm:text-4xl">
          Monetize, protect, and cash out without Stripe.
        </h2>
        <p className="mt-3 text-base leading-relaxed text-slate-600">
          Every workflow below runs live against Stellar Testnet. Jump directly into any module in
          the interactive console with zero wallet setup.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {BENTO_CARDS.map((card) => (
          <BentoCard key={card.id} card={card} />
        ))}
      </div>
    </section>
  );
}
