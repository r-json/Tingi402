import { Bot, CheckCircle2, Cpu, Globe, XCircle } from "lucide-react";

const WITHOUT_ITEMS = [
  "Blocked from Stripe without a US company or foreign bank account",
  "Forced to charge $20/mo subscriptions nobody buys just to try a tool",
  "Strangers don't trust indie APIs with upfront money",
  "Crypto earnings stay stuck in a wallet instead of local spending money",
] as const;

const WITH_ITEMS = [
  "Wrap any route in 5 lines of TypeScript",
  "Earn $0.01 per request globally — no credit cards or caller gas fees",
  "Built-in escrow refunds crashed jobs automatically",
  "Cash out safely via local QR rails (QRPh, PIX, PromptPay) with 6 XDR checks",
] as const;

const PERSONAS = [
  {
    title: "Indie AI & Tool Builders",
    description:
      "Monetize receipt OCR, web scrapers, or PDF parsers per request. Let anyone try your API for $0.01 instead of bouncing at a $20 paywall.",
    tag: "OCR · Scrapers · PDF Parsers",
    icon: Cpu,
  },
  {
    title: "PH, LatAm & Emerging-Market Devs",
    description:
      "Get paid globally from Manila, Santiago, or Istanbul without a US LLC or Stripe merchant account—and withdraw earnings into local currency.",
    tag: "Philippines · LatAm · Global South",
    icon: Globe,
  },
  {
    title: "AI Agents & MCP Tools",
    description:
      "Let autonomous agents pay $0.01 per tool call over standard HTTP 402—no human credit cards, billing dashboards, or subscription lock-in.",
    tag: "AI Agents · MCP Tools · CLI",
    icon: Bot,
  },
] as const;

function ComparisonCard(props: {
  eyebrow: string;
  title: string;
  items: readonly string[];
  positive: boolean;
}) {
  const frameCls = props.positive
    ? "border-[#FA5D19]/30 bg-white shadow-card"
    : "border-dashed border-neutral-200 bg-[#FAFAFA]";
  const pillCls = props.positive
    ? "border-[#FA5D19]/25 bg-[#FFF3ED] text-[#FA5D19]"
    : "border-neutral-200 bg-white text-[#52525B]";

  return (
    <div className={`rounded-2xl border p-6 sm:p-7 ${frameCls}`}>
      <span
        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${pillCls}`}
      >
        {props.eyebrow}
      </span>
      <h3 className="mt-3 text-lg font-semibold tracking-[-0.025em] text-[#0A0A0A]">
        {props.title}
      </h3>
      <ul className="mt-5 space-y-3.5">
        {props.items.map((text) => (
          <li
            key={text}
            className="flex items-start gap-2.5 text-sm leading-relaxed text-[#52525B]"
          >
            {props.positive ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
            )}
            <span className={props.positive ? "text-[#0A0A0A]" : ""}>{text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PersonaCard({ item }: { item: (typeof PERSONAS)[number] }) {
  const Icon = item.icon;
  return (
    <article className="flex flex-col justify-between p-6">
      <div>
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-neutral-200 bg-[#FAFAFA] text-[#FA5D19]">
          <Icon className="h-4 w-4" />
        </span>
        <h4 className="mt-4 text-base font-semibold tracking-[-0.02em] text-[#0A0A0A]">
          {item.title}
        </h4>
        <p className="mt-2 text-sm leading-relaxed text-[#52525B]">{item.description}</p>
      </div>
      <div className="mt-5 border-t border-dashed border-neutral-200 pt-3.5">
        <span className="font-mono text-[11px] font-medium text-neutral-500">{item.tag}</span>
      </div>
    </article>
  );
}

function PersonaGrid() {
  return (
    <div id="who-its-for" className="mt-16 scroll-mt-24">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <div className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#FA5D19]">
            Who Is This For?
          </div>
          <h3 className="mt-2 text-2xl font-bold tracking-[-0.03em] text-[#0A0A0A] sm:text-3xl">
            Built for builders shipping globally from anywhere.
          </h3>
        </div>
        <span className="font-mono text-xs text-neutral-500">
          Zero Stripe · Zero US LLC · Instant Payouts
        </span>
      </div>
      <div className="mt-7 grid grid-cols-1 divide-y divide-dashed divide-neutral-200 overflow-hidden rounded-2xl border border-dashed border-neutral-200 bg-white md:grid-cols-3 md:divide-x md:divide-y-0">
        {PERSONAS.map((item) => (
          <PersonaCard key={item.title} item={item} />
        ))}
      </div>
    </div>
  );
}

export function WhyItExistsSection() {
  return (
    <section
      id="why-it-exists"
      className="border-b border-dashed border-neutral-200 bg-[#FAFAFA] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-5xl px-5 sm:px-8">
        <div className="max-w-2xl">
          <div className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#FA5D19]">
            What Problem Does This Solve?
          </div>
          <h2 className="mt-2.5 text-3xl font-bold tracking-[-0.035em] text-[#0A0A0A] sm:text-4xl">
            Stripe for APIs — built for developers where Stripe doesn&apos;t work.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#52525B]">
            In the Philippines, <span className="italic text-[#0A0A0A]">tingi</span> means buying
            only the exact small amount you need instead of a whole bottle. Tingi402 brings{" "}
            <span className="italic text-[#0A0A0A]">tingi</span> pricing ($0.01 per API call) to the
            web over standard HTTP <code className="font-mono text-xs text-[#0A0A0A]">402</code>.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          <ComparisonCard
            eyebrow="Before"
            title="Without Tingi402"
            items={WITHOUT_ITEMS}
            positive={false}
          />
          <ComparisonCard eyebrow="After" title="With Tingi402" items={WITH_ITEMS} positive />
        </div>

        <PersonaGrid />
      </div>
    </section>
  );
}
