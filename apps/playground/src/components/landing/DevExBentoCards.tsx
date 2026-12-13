"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Lock, Play, ShieldAlert, Terminal } from "lucide-react";
import { useState, type ReactNode } from "react";

interface SandboxLogEntry {
  id: number;
  status: string;
  merchant: string;
  ms: number;
  earned: string;
}

const SAMPLE_CALLS = [
  { merchant: "Jollibee BGC · 2 items", ms: 420 },
  { merchant: "Mercury Drug Makati · 2 items", ms: 385 },
  { merchant: "7-Eleven Ortigas · 2 items", ms: 410 },
  { merchant: "SM Supermarket Aura · 4 items", ms: 445 },
] as const;

const INITIAL_LOGS: SandboxLogEntry[] = [
  { id: 4, status: "200 OK", merchant: "Jollibee BGC · 2 items", ms: 418, earned: "+$0.01" },
  { id: 3, status: "200 OK", merchant: "Mercury Drug Makati · 2 items", ms: 392, earned: "+$0.01" },
  { id: 2, status: "200 OK", merchant: "7-Eleven Ortigas · 2 items", ms: 405, earned: "+$0.01" },
  {
    id: 1,
    status: "402 -> 200",
    merchant: "First unpaid request unlocked",
    ms: 460,
    earned: "+$0.01",
  },
];

function DarkPillToken({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex whitespace-nowrap rounded-md border border-white/10 bg-[#141414] px-2 py-0.5 font-mono text-[11px] text-neutral-200">
      {children}
    </span>
  );
}

function BentoShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-white/[0.09] bg-[#080808] p-6">
      <div
        className="resend-top-sheen pointer-events-none absolute inset-x-0 top-0 h-px"
        aria-hidden
      />
      <div>
        <h3 className="text-base font-semibold tracking-[-0.02em] text-white">{title}</h3>
        <p className="mt-1 text-xs leading-relaxed text-neutral-400">{subtitle}</p>
      </div>
      <div className="mt-5">{children}</div>
    </div>
  );
}

function SandboxLogRow({ entry }: { entry: SandboxLogEntry }) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22 }}
      className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-[#0E0E0E] px-3 py-2.5 font-mono text-[11px]"
    >
      <div className="flex min-w-0 items-center gap-2">
        <span className="shrink-0 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-400">
          {entry.status}
        </span>
        <span className="truncate text-neutral-300">{entry.merchant}</span>
      </div>
      <div className="flex shrink-0 items-center gap-2 tabular-nums">
        <span className="text-neutral-500">{entry.ms}ms</span>
        <span className="whitespace-nowrap font-semibold text-emerald-400">{entry.earned}</span>
      </div>
    </motion.div>
  );
}

function SandboxControlBar(props: { totalUsd: string; onSimulate: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#111111] p-2">
      <div className="flex min-w-0 items-center gap-2 pl-1">
        <span className="whitespace-nowrap rounded-md border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-emerald-400">
          Earned +${props.totalUsd}
        </span>
        <span className="truncate font-mono text-xs text-neutral-300">POST /api/scan-receipt</span>
      </div>
      <button
        type="button"
        onClick={props.onSimulate}
        className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#FA5D19] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#E04D0E]"
      >
        <Play className="h-3 w-3" />
        <span>Simulate Call</span>
      </button>
    </div>
  );
}

export function InstantSandboxBentoCard() {
  const [logs, setLogs] = useState<SandboxLogEntry[]>(INITIAL_LOGS);
  const [count, setCount] = useState(4);

  const handleSimulate = () => {
    const nextId = count + 1;
    const sample = SAMPLE_CALLS[nextId % SAMPLE_CALLS.length]!;
    const nextEntry: SandboxLogEntry = {
      id: nextId,
      status: "200 OK",
      merchant: sample.merchant,
      ms: sample.ms,
      earned: "+$0.01",
    };
    setCount(nextId);
    setLogs((prev) => [nextEntry, ...prev.slice(0, 4)]);
  };

  return (
    <BentoShell
      title="Instant Testnet Sandbox"
      subtitle="Test paid $0.01 requests with zero wallet setup and inspect every settled API response."
    >
      <SandboxControlBar totalUsd={(count * 0.01).toFixed(2)} onSimulate={handleSimulate} />
      <div className="mask-fade-bottom mt-4 h-[196px] space-y-2 overflow-hidden">
        <AnimatePresence initial={false}>
          {logs.map((entry) => (
            <SandboxLogRow key={entry.id} entry={entry} />
          ))}
        </AnimatePresence>
      </div>
    </BentoShell>
  );
}

function TimelineItem(props: {
  icon: typeof Lock;
  nodeCls: string;
  badgeLabel: string;
  badgeCls: string;
  children: ReactNode;
}) {
  const Icon = props.icon;
  return (
    <div className="relative pl-9">
      <span
        className={`absolute left-0 top-0.5 flex h-6 w-6 items-center justify-center rounded-full border ${props.nodeCls}`}
      >
        <Icon className="h-3 w-3" />
      </span>
      <div className="flex flex-wrap items-center gap-1.5 text-xs leading-6 text-neutral-300">
        <span
          className={`whitespace-nowrap rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold ${props.badgeCls}`}
        >
          {props.badgeLabel}
        </span>
        {props.children}
      </div>
    </div>
  );
}

function GuardTimelineItems() {
  return (
    <div className="relative space-y-5 pt-1 before:absolute before:bottom-3 before:left-[11px] before:top-3 before:w-px before:bg-white/10">
      <TimelineItem
        icon={Lock}
        nodeCls="border-amber-500/40 bg-amber-500/15 text-amber-400"
        badgeLabel="Locked"
        badgeCls="border-amber-500/30 bg-amber-500/10 text-amber-300"
      >
        <span className="font-mono tabular-nums text-white">$1.00</span>
        <span>in</span>
        <DarkPillToken>Safe Escrow</DarkPillToken>
        <span>for</span>
        <DarkPillToken>BIR Q4 Receipt Batch</DarkPillToken>
      </TimelineItem>
      <TimelineItem
        icon={CheckCircle2}
        nodeCls="border-emerald-500/40 bg-emerald-500/15 text-emerald-400"
        badgeLabel="Released"
        badgeCls="border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
      >
        <span>on</span>
        <DarkPillToken>200 OK</DarkPillToken>
        <span>after</span>
        <DarkPillToken>Output Hash Verified</DarkPillToken>
      </TimelineItem>
      <TimelineItem
        icon={ShieldAlert}
        nodeCls="border-rose-500/40 bg-rose-500/15 text-rose-400"
        badgeLabel="Blocked"
        badgeCls="border-rose-500/30 bg-rose-500/10 text-rose-300"
      >
        <span>tampered payout</span>
        <DarkPillToken>GAIAN-PH-10605X</DarkPillToken>
        <span>by</span>
        <DarkPillToken>6-Point Safety Check</DarkPillToken>
      </TimelineItem>
    </div>
  );
}

export function GuardTimelineBentoCard() {
  return (
    <BentoShell
      title="Crash Protection & Payout Guard"
      subtitle="Every heavy job and cash-out runs through verifiable escrow and 6 pre-sign safety rules."
    >
      <GuardTimelineItems />
      <div className="mt-6 flex items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-[#0D0D0D] px-3.5 py-2.5 text-[11px] text-neutral-400">
        <span className="inline-flex items-center gap-1.5">
          <Terminal className="h-3.5 w-3.5 text-[#FA5D19]" />
          Every check is auditable in the Judge Proof tab
        </span>
        <span className="whitespace-nowrap font-mono text-emerald-400">0 blind signs</span>
      </div>
    </BentoShell>
  );
}
