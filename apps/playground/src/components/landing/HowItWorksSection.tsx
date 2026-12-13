import { ArrowRight, Banknote, ShieldCheck, Zap } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Step1PreviewVisual, Step2PreviewVisual, Step3PreviewVisual } from "./StepPreviewVisuals";

interface StoryCardMeta {
  stepNumber: string;
  title: string;
  description: string;
  poweredBy: string;
  href: string;
  cta: string;
  icon: typeof Zap;
  visual: ReactNode;
}

const STORY_CARDS: readonly StoryCardMeta[] = [
  {
    stepNumber: "01",
    title: "Earn $0.01 per call",
    description:
      "Lock your API behind a 1-cent paywall. Users pay per click—no subscriptions, no Stripe, no gas fees.",
    poweredBy: "Powered by Stellar x402 + Reflector",
    href: "/console?step=1",
    cta: "Try Step 1",
    icon: Zap,
    visual: <Step1PreviewVisual />,
  },
  {
    stepNumber: "02",
    title: "Protect $1.00 big jobs",
    description:
      "Make strangers trust your indie API. Hold payment in escrow until your server succeeds—or auto-refund if it crashes.",
    poweredBy: "Powered by Trustless Work",
    href: "/console?step=2",
    cta: "Try Step 2",
    icon: ShieldCheck,
    visual: <Step2PreviewVisual />,
  },
  {
    stepNumber: "03",
    title: "Cash out to PHP",
    description:
      "Turn your API earnings into Pesos via QRPh/GCash, with a built-in safety check that blocks tampered withdrawals.",
    poweredBy: "Powered by Gaian v2 + 6-Point Guard",
    href: "/console?step=3",
    cta: "Try Step 3",
    icon: Banknote,
    visual: <Step3PreviewVisual />,
  },
];

function StoryCard({ card }: { card: StoryCardMeta }) {
  const Icon = card.icon;
  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-slate-900/[0.08] bg-white p-6 shadow-card transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-card-hover">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-blue-200/70 bg-[#EFF6FF] text-[#2563EB]">
            <Icon className="h-4 w-4" />
          </span>
          <span className="font-mono text-xs font-semibold text-slate-400">
            STEP {card.stepNumber}
          </span>
        </div>

        <h3 className="mt-4 text-lg font-semibold tracking-[-0.02em] text-slate-950">
          {card.stepNumber}. {card.title}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">{card.description}</p>
        <div className="mt-5">{card.visual}</div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
        <span className="truncate text-[11px] font-medium text-slate-500">{card.poweredBy}</span>
        <Link
          href={card.href}
          className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-sm font-semibold text-[#2563EB] transition group-hover:text-[#1D4ED8]"
        >
          <span>{card.cta}</span>
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
    </article>
  );
}

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="border-y border-slate-900/[0.07] bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
        <div className="max-w-2xl">
          <div className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#2563EB]">
            How It Works · Demo: ReceiptAI (Built in Manila)
          </div>
          <h2 className="mt-2.5 text-3xl font-semibold tracking-[-0.03em] text-slate-950 sm:text-4xl">
            From API call to Pesos in 3 steps.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            Follow one complete indie API business end-to-end. Every step runs live on Stellar
            Testnet—try any step in one click with zero wallet setup.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {STORY_CARDS.map((card) => (
            <StoryCard key={card.stepNumber} card={card} />
          ))}
        </div>
      </div>
    </section>
  );
}
