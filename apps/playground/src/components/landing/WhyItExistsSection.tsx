import { CheckCircle2, XCircle } from "lucide-react";

const WITHOUT_ITEMS = [
  "Blocked from Stripe without a US LLC or foreign bank account",
  "Forced to sell $20/mo subscriptions nobody wants just to try an API",
  "Customers hesitate to trust indie APIs with upfront payments",
  "Crypto earnings stay stuck in a wallet instead of local spending money",
] as const;

const WITH_ITEMS = [
  "Drop in 5 lines of TypeScript on any Next.js or Express route",
  "Charge $0.01 per click globally with no credit card or user gas fees",
  "Built-in escrow refunds crashed jobs automatically so clients trust you",
  "Cash out safely to local Philippine QRPh / GCash with 6 safety checks",
] as const;

function ComparisonColumn(props: {
  label: string;
  title: string;
  items: readonly string[];
  positive: boolean;
}) {
  const cardCls = props.positive
    ? "border-blue-200 bg-white ring-1 ring-blue-100 shadow-card"
    : "border-slate-900/[0.08] bg-white/75 shadow-2xs";
  const pillCls = props.positive
    ? "border-blue-200 bg-[#EFF6FF] text-[#1D4ED8]"
    : "border-slate-200 bg-slate-100 text-slate-600";

  return (
    <div className={`rounded-2xl border p-6 sm:p-7 ${cardCls}`}>
      <span
        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${pillCls}`}
      >
        {props.label}
      </span>
      <h3 className="mt-3 text-lg font-semibold tracking-[-0.02em] text-slate-950">
        {props.title}
      </h3>
      <ul className="mt-5 space-y-3.5">
        {props.items.map((text) => (
          <li
            key={text}
            className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-700"
          >
            {props.positive ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
            ) : (
              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
            )}
            <span>{text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function WhyItExistsSection() {
  return (
    <section className="mx-auto max-w-[1320px] px-5 py-16 sm:px-8 lg:py-20">
      <div className="max-w-2xl">
        <div className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#2563EB]">
          Why Does This Exist?
        </div>
        <h2 className="mt-2.5 text-3xl font-semibold tracking-[-0.03em] text-slate-950 sm:text-4xl">
          Stripe for APIs — built for developers where Stripe doesn&apos;t work.
        </h2>
        <p className="mt-3 text-base leading-relaxed text-slate-600">
          Great indie tools get built in Manila, Santiago, and Jakarta every day—but global
          monetization is still broken for anyone outside Stripe&apos;s supported countries.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ComparisonColumn
          label="Before"
          title="Without Tingi402"
          items={WITHOUT_ITEMS}
          positive={false}
        />
        <ComparisonColumn label="After" title="With Tingi402" items={WITH_ITEMS} positive />
      </div>
    </section>
  );
}
