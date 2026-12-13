import { Bot, Cpu, Globe } from "lucide-react";

const PERSONAS = [
  {
    title: "Indie AI & Tool Builders",
    description:
      "Monetize receipt OCR, web scrapers, PDF parsers, or LLM wrappers per request. Let anyone try your API for $0.01 instead of bouncing at a $20 paywall.",
    tag: "OCR · Scrapers · LLM Wrappers",
    icon: Cpu,
  },
  {
    title: "Emerging-Market SaaS Devs",
    description:
      "Get paid globally from Manila, Santiago, or Istanbul without needing a US LLC or Stripe account—and withdraw earnings straight to local QR rails.",
    tag: "Philippines · LatAm · Global South",
    icon: Globe,
  },
  {
    title: "Autonomous AI Agents",
    description:
      "Let AI apps and coding agents pay $0.01 per tool call automatically over HTTP 402—no human credit cards, billing dashboards, or API key renewals.",
    tag: "AI Agents · MCP Tools · CLI",
    icon: Bot,
  },
] as const;

type PersonaItem = (typeof PERSONAS)[number];

function PersonaCard({ item }: { item: PersonaItem }) {
  const Icon = item.icon;
  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-900/[0.08] bg-white p-6 shadow-card">
      <div>
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-[#F8FAFC] text-[#2563EB]">
          <Icon className="h-5 w-5" />
        </span>
        <h3 className="mt-4 text-lg font-semibold tracking-[-0.02em] text-slate-950">
          {item.title}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.description}</p>
      </div>
      <div className="mt-5 pt-4 border-t border-slate-100">
        <span className="inline-flex rounded-md border border-slate-200 bg-[#F8FAFC] px-2.5 py-1 font-mono text-[11px] font-medium text-slate-600">
          {item.tag}
        </span>
      </div>
    </article>
  );
}

export function WhoItsForSection() {
  return (
    <section id="who-its-for" className="mx-auto max-w-[1320px] px-5 py-16 sm:px-8 lg:py-20">
      <div className="max-w-2xl">
        <div className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#2563EB]">
          Who Is This For?
        </div>
        <h2 className="mt-2.5 text-3xl font-semibold tracking-[-0.03em] text-slate-950 sm:text-4xl">
          Built for developers shipping globally from anywhere.
        </h2>
        <p className="mt-3 text-base leading-relaxed text-slate-600">
          Whether you are monetizing a weekend API from Manila or letting AI agents pay for tools on
          the fly, Tingi402 handles pricing, trust, and payout safety.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
        {PERSONAS.map((item) => (
          <PersonaCard key={item.title} item={item} />
        ))}
      </div>
    </section>
  );
}
