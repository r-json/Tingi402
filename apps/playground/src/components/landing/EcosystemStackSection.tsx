import { Activity, Lock, QrCode, Wallet, Zap } from "lucide-react";

const STACK_TOOLS = [
  {
    name: "Stellar x402",
    badge: "@x402/stellar",
    role: "Instant $0.01 pay-per-call settlement with zero buyer gas fees",
    icon: Zap,
  },
  {
    name: "Trustless Work",
    badge: "Soroban Escrow",
    role: "Automated $1.00 escrow that pays on 200 OK or refunds on 500 crash",
    icon: Lock,
  },
  {
    name: "Reflector Oracle",
    badge: "SEP-40 FX",
    role: "Live on-chain exchange rates for XLM, BRL, MXN, and global pricing",
    icon: Activity,
  },
  {
    name: "Cavos Wallets",
    badge: "@cavos/kit",
    role: "Zero-gas email, Google, and GitHub wallets for instant onboarding",
    icon: Wallet,
  },
  {
    name: "Gaian v2",
    badge: "QRPh · Chain 148",
    role: "Live Philippine QRPh/GCash quotes verified by our 6-point XDR guard",
    icon: QrCode,
  },
] as const;

type StackToolItem = (typeof STACK_TOOLS)[number];

function StackBadgeCard({ tool }: { tool: StackToolItem }) {
  const Icon = tool.icon;
  return (
    <div className="rounded-xl border border-slate-900/[0.08] bg-white p-4 shadow-2xs transition hover:border-blue-200 hover:shadow-card">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-[#F8FAFC] text-[#2563EB]">
          <Icon className="h-4 w-4" />
        </span>
        <span className="rounded bg-[#F8FAFC] px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-500 ring-1 ring-slate-200/80">
          {tool.badge}
        </span>
      </div>
      <h3 className="mt-3 text-sm font-semibold text-slate-950">{tool.name}</h3>
      <p className="mt-1 text-xs leading-relaxed text-slate-600">{tool.role}</p>
    </div>
  );
}

export function EcosystemStackSection() {
  return (
    <section id="under-the-hood" className="mx-auto max-w-[1320px] px-5 py-16 sm:px-8">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#2563EB]">
            Under the Hood · Powered by Stellar
          </div>
          <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-slate-950 sm:text-3xl">
            5 live Stellar protocols working together behind one simple SDK.
          </h2>
        </div>
        <span className="whitespace-nowrap rounded-full border border-slate-200 bg-white px-3 py-1 font-mono text-[11px] font-medium text-slate-600">
          All 5 Verified Live on Testnet
        </span>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {STACK_TOOLS.map((tool) => (
          <StackBadgeCard key={tool.name} tool={tool} />
        ))}
      </div>
    </section>
  );
}
