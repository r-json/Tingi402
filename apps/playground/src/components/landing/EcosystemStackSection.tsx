import { Activity, Lock, QrCode, Wallet, Zap } from "lucide-react";

const STACK_TOOLS = [
  {
    name: "Stellar x402",
    badge: "@x402/stellar",
    role: "Gasless Soroban SignAuthEntry micropayments",
    icon: Zap,
  },
  {
    name: "Trustless Work",
    badge: "Soroban Escrow",
    role: "Single-Release Soroban API SLA escrow",
    icon: Lock,
  },
  {
    name: "Reflector SEP-40",
    badge: "On-Chain Oracle",
    role: "Live on-chain XLM/USD & emerging FX oracle",
    icon: Activity,
  },
  {
    name: "Cavos",
    badge: "@cavos/kit",
    role: "0-XLM embedded classic G... wallets",
    icon: Wallet,
  },
  {
    name: "Gaian v2",
    badge: "Chain 148",
    role: "PH QRPh/GCash FX + 6-point XDR guard",
    icon: QrCode,
  },
] as const;

type StackToolItem = (typeof STACK_TOOLS)[number];

function StackToolCard({ tool }: { tool: StackToolItem }) {
  const Icon = tool.icon;
  return (
    <div className="rounded-xl border border-slate-900/[0.08] bg-[#F5F7FA]/75 p-4 transition hover:border-blue-200 hover:bg-white hover:shadow-card">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#2563EB] shadow-2xs">
          <Icon className="h-4 w-4" />
        </span>
        <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-500 ring-1 ring-slate-200/80">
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
    <section id="architecture" className="border-y border-slate-900/[0.07] bg-white py-14 sm:py-16">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#2563EB]">
              Stellar Ecosystem Stack
            </div>
            <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-slate-950 sm:text-3xl">
              Built on 5 audited Stellar protocols—zero custom Rust contracts.
            </h2>
          </div>
          <span className="whitespace-nowrap rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-mono text-[11px] font-medium text-slate-600">
            100% TypeScript Monorepo
          </span>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {STACK_TOOLS.map((tool) => (
            <StackToolCard key={tool.name} tool={tool} />
          ))}
        </div>
      </div>
    </section>
  );
}
