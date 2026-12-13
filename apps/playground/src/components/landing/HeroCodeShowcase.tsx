"use client";

import { CheckCircle2, Lock, ShieldCheck, Zap } from "lucide-react";
import { DarkCodePanel } from "../code/DarkCodePanel";

const HERO_SNIPPET = `import { withTingi402 } from "@tingi402/middleware/next";

export const POST = withTingi402(
  {
    mode: "x402",
    priceUsd: "0.01",
    payTo: process.env.TINGI402_PAY_TO!,
    network: "stellar:testnet",
  },
  async (_req, ctx) => Response.json({
    ok: true,
    txHash: ctx.payment.txHash,
  })
);`;

interface FloatingProofItem {
  id: string;
  label: string;
  detail: string;
  badge: string;
  badgeCls: string;
  iconCls: string;
  icon: "x402" | "escrow" | "gaian";
  delay: string;
}

const PROOF_CARDS: readonly FloatingProofItem[] = [
  {
    id: "x402",
    label: "HTTP 402 → $0.01 USDC Settled",
    detail: "OpenZeppelin Facilitator · 0 XLM Gas",
    badge: "200 OK",
    badgeCls: "border-emerald-200 bg-emerald-50 text-emerald-700",
    iconCls: "bg-blue-50 text-[#2563EB]",
    icon: "x402",
    delay: "140ms",
  },
  {
    id: "escrow",
    label: "Trustless Work Escrow",
    detail: "200 OK Release / 500 Auto-Refund",
    badge: "$1.00 SLA",
    badgeCls: "border-amber-200 bg-amber-50 text-amber-800",
    iconCls: "bg-amber-50 text-amber-700",
    icon: "escrow",
    delay: "220ms",
  },
  {
    id: "gaian",
    label: "Gaian QRPh Cash-Out",
    detail: "6/6 Anti-Blind-Sign Verified",
    badge: "VERIFIED",
    badgeCls: "border-emerald-200 bg-emerald-50 text-emerald-700",
    iconCls: "bg-emerald-50 text-emerald-700",
    icon: "gaian",
    delay: "300ms",
  },
];

function ProofIcon({ kind }: { kind: FloatingProofItem["icon"] }) {
  if (kind === "x402") return <Zap className="h-3.5 w-3.5" />;
  if (kind === "escrow") return <Lock className="h-3.5 w-3.5" />;
  return <ShieldCheck className="h-3.5 w-3.5" />;
}

function ProofConnectorSvg() {
  return (
    <div className="flex justify-center py-0.5" aria-hidden>
      <svg width="260" height="22" viewBox="0 0 260 22" fill="none">
        <path d="M130 0V11" stroke="#CBD5E1" strokeWidth="1.5" />
        <path d="M24 11H236" stroke="#CBD5E1" strokeWidth="1.5" />
        <path
          d="M24 11V22M130 11V22M236 11V22"
          stroke="#2563EB"
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />
        <circle cx="130" cy="11" r="3" fill="#2563EB" />
      </svg>
    </div>
  );
}

function FloatingProofCard({ item }: { item: FloatingProofItem }) {
  return (
    <div
      style={{ animationDelay: item.delay }}
      className="animate-fade-up flex items-center justify-between gap-3 rounded-xl border border-slate-900/[0.08] bg-white/95 px-3.5 py-2.5 shadow-card backdrop-blur-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-card-hover"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${item.iconCls}`}
        >
          <ProofIcon kind={item.icon} />
        </span>
        <div className="min-w-0">
          <div className="truncate text-xs font-semibold text-slate-950">{item.label}</div>
          <div className="truncate font-mono text-[11px] text-slate-500">{item.detail}</div>
        </div>
      </div>
      <span
        className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${item.badgeCls}`}
      >
        <CheckCircle2 className="h-3 w-3" />
        {item.badge}
      </span>
    </div>
  );
}

export function HeroCodeShowcase() {
  return (
    <div className="relative">
      <div className="animate-fade-up" style={{ animationDelay: "60ms" }}>
        <DarkCodePanel
          filename="app/api/receipt-ocr/route.ts"
          code={HERO_SNIPPET}
          lang="ts"
          footer={
            <div className="flex items-center justify-between border-t border-[#1E293B] bg-[#0F172A]/70 px-4 py-2 font-mono text-[11px] text-slate-400">
              <span>5 lines · Zero custom Rust contracts</span>
              <span className="inline-flex items-center gap-1.5 text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                stellar:testnet
              </span>
            </div>
          }
        />
      </div>

      <ProofConnectorSvg />

      <div className="space-y-2.5">
        {PROOF_CARDS.map((item) => (
          <FloatingProofCard key={item.id} item={item} />
        ))}
      </div>
    </div>
  );
}
