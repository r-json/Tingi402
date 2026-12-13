import {
  ArrowRight,
  CheckCircle2,
  Lock,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Unlock,
} from "lucide-react";
import { DarkCodePanel } from "../code/DarkCodePanel";

const FIVE_LINE_SNIPPET = `import {
  withTingi402,
} from "@tingi402/middleware/next";

export const POST = withTingi402(
  {
    priceUsd: "0.01",
    payTo: process.env.TINGI402_PAY_TO!,
  },
  async (req) => Response.json(await scan(req))
);`;

const SAFETY_BARS = ["Wallet", "Vault", "USDC", "Amount", "Order ID", "Valid"] as const;

export function Step1StageVisual() {
  return (
    <div className="space-y-2.5 rounded-2xl border border-neutral-200/80 bg-[#FAFAFA] p-4 text-xs">
      <div className="flex items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <Lock className="h-3.5 w-3.5 text-amber-600" />
          <span className="font-medium text-[#0A0A0A]">1. Caller requests your API</span>
        </div>
        <span className="whitespace-nowrap rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-800">
          Locked ($0.01)
        </span>
      </div>

      <div className="flex items-center justify-between gap-2 rounded-xl border border-[#FA5D19]/30 bg-[#FFF3ED] px-3.5 py-2.5">
        <span className="font-semibold text-[#C2410C]">2. Caller clicks Pay $0.01</span>
        <span className="whitespace-nowrap font-mono text-[10px] font-semibold text-[#FA5D19]">
          ~5s · No card or gas fee
        </span>
      </div>

      <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-950">
            <Unlock className="h-3.5 w-3.5 text-emerald-600" />
            3. Receipt data unlocked
          </span>
          <span className="whitespace-nowrap rounded-full border border-emerald-200 bg-white px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-emerald-700">
            Earned +$0.01
          </span>
        </div>
        <div className="mt-2 flex items-center justify-between border-t border-emerald-200/70 pt-2 font-mono text-[11px] text-emerald-900">
          <span>Jollibee BGC · 2 items</span>
          <span className="whitespace-nowrap tabular-nums">₱245.00</span>
        </div>
      </div>
    </div>
  );
}

function VaultOutcomeTile(props: { positive: boolean; title: string; body: string; pill: string }) {
  const frameCls = props.positive
    ? "border-emerald-200 bg-emerald-50/80 text-emerald-900"
    : "border-rose-200 bg-rose-50/80 text-rose-900";
  const pillCls = props.positive
    ? "border-emerald-200 bg-white text-emerald-700"
    : "border-rose-200 bg-white text-rose-700";

  return (
    <div className={`rounded-xl border p-3.5 ${frameCls}`}>
      <div className="flex items-center gap-1.5 font-semibold">
        {props.positive ? (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
        ) : (
          <RotateCcw className="h-4 w-4 shrink-0 text-rose-600" />
        )}
        <span>{props.title}</span>
      </div>
      <p className="mt-1 text-[11px] leading-relaxed opacity-85">{props.body}</p>
      <span
        className={`mt-2.5 inline-flex whitespace-nowrap rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${pillCls}`}
      >
        {props.pill}
      </span>
    </div>
  );
}

export function Step2StageVisual() {
  return (
    <div className="space-y-3 rounded-2xl border border-neutral-200/80 bg-[#FAFAFA] p-4 text-xs">
      <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-amber-950">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <Lock className="h-3.5 w-3.5 text-amber-600" />
          Neutral Safe Vault · PH-BIR-Q4-Receipts-Batch
        </span>
        <span className="whitespace-nowrap font-mono text-[11px] font-semibold tabular-nums">
          $1.00 held
        </span>
      </div>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <VaultOutcomeTile
          positive
          title="API Works (200 OK)"
          body="Output delivered cleanly. Vault pays you directly."
          pill="You earn +$1.00"
        />
        <VaultOutcomeTile
          positive={false}
          title="Server Crashes (500)"
          body="Job failed mid-run. Vault returns full payment automatically."
          pill="Caller refunded $1.00"
        />
      </div>
    </div>
  );
}

export function Step3StageVisual() {
  return (
    <div className="space-y-3 rounded-2xl border border-neutral-200/80 bg-[#FAFAFA] p-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-white px-3.5 py-3 font-mono font-semibold tabular-nums">
        <span className="whitespace-nowrap text-[#0A0A0A]">$5.00 USDC</span>
        <ArrowRight className="h-3.5 w-3.5 text-neutral-400" />
        <span className="whitespace-nowrap text-emerald-600">₱317.57 PHP</span>
      </div>

      <div className="rounded-xl border border-neutral-200 bg-white p-3">
        <div className="flex items-center justify-between text-[11px]">
          <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" />6 Safety Checks Before Signing
          </span>
          <span className="font-mono text-[10px] text-neutral-500">TINGI402 DEV SHOP</span>
        </div>
        <div className="mt-2.5 grid grid-cols-6 gap-1.5">
          {SAFETY_BARS.map((label) => (
            <div key={label} className="space-y-1 text-center">
              <div className="h-1.5 rounded-full bg-emerald-500" />
              <span className="block truncate text-[9px] font-medium text-neutral-500">
                {label}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-rose-900">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-rose-600" />
          Tampered Order ID Caught &amp; Blocked
        </span>
        <span className="whitespace-nowrap font-mono text-[10px] font-semibold text-rose-700">
          Money Safe
        </span>
      </div>
    </div>
  );
}

export function StepCodeStageVisual() {
  return (
    <DarkCodePanel filename="app/api/scan-receipt/route.ts" code={FIVE_LINE_SNIPPET} lang="ts" />
  );
}
