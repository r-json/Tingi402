"use client";

import { Loader2, Shield, ShieldAlert, ShieldCheck } from "lucide-react";
import {
  POLICY_RULES,
  type GaianAuditUi,
  type GaianCheckUi,
  type GaianVerifyResponse,
  type PolicyRuleMeta,
} from "./types";

interface SecurityPolicyCardProps {
  busyMode: "verify" | "tamper" | null;
  result: GaianVerifyResponse | null;
  onVerifyClean: () => void;
  onSimulateTamper: () => void;
}

const RULE_STYLES = {
  pass: {
    card: "border-emerald-200 bg-emerald-50/45",
    pill: "border-emerald-200 bg-white text-emerald-700",
    label: "SAFE",
  },
  fail: {
    card: "border-rose-300 bg-rose-50/80",
    pill: "border-rose-200 bg-white text-rose-700",
    label: "BLOCKED",
  },
  pending: {
    card: "border-neutral-200/80 bg-[#FAFAFA]",
    pill: "border-neutral-200 bg-white text-neutral-500",
    label: "READY",
  },
} as const;

function HighlightedDiffValue({ expected, actual }: { expected: string; actual: string }) {
  return (
    <span className="break-all font-mono text-xs">
      {actual.split("").map((ch, idx) =>
        expected[idx] !== ch ? (
          <span
            key={idx}
            className="rounded bg-rose-200 px-0.5 font-bold text-rose-950 underline decoration-rose-600"
          >
            {ch}
          </span>
        ) : (
          <span key={idx}>{ch}</span>
        )
      )}
    </span>
  );
}

function OrderIdDiffBox({ expected, actual }: { expected: string; actual: string }) {
  return (
    <div className="mt-3 grid grid-cols-1 gap-2 rounded-xl border border-rose-200 bg-white p-3 sm:grid-cols-2">
      <div className="min-w-0 rounded-lg border border-neutral-200 bg-[#FAFAFA] px-3 py-2">
        <div className="text-[10px] font-semibold uppercase tracking-wide text-neutral-500">
          Your Real Order ID
        </div>
        <div className="mt-1 break-all font-mono text-xs font-medium text-[#0A0A0A]">
          {expected}
        </div>
      </div>
      <div className="min-w-0 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2">
        <div className="text-[10px] font-semibold uppercase tracking-wide text-rose-700">
          Tampered Order ID (1-Char Swap)
        </div>
        <div className="mt-1 text-rose-900">
          <HighlightedDiffValue expected={expected} actual={actual} />
        </div>
      </div>
    </div>
  );
}

function resolveTamperPair(audit: GaianAuditUi, tamper?: GaianVerifyResponse["tamper"]) {
  const memoCheck = audit.checks.memoTextMatch;
  const expected = tamper ? tamper.originalMemo : memoCheck ? memoCheck.expected : "";
  const actual = tamper ? tamper.tamperedMemo : memoCheck ? memoCheck.actual : "";
  return { expected, actual };
}

function SafetyOutcomeBanner({
  audit,
  tamper,
}: {
  audit: GaianAuditUi;
  tamper?: GaianVerifyResponse["tamper"];
}) {
  if (audit.ok) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-emerald-950">
          <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600" />
          <span>Safe to Confirm (6/6 Safety Rules Passed)</span>
        </div>
        <p className="mt-1 pl-7 text-xs leading-relaxed text-emerald-800">
          Every payout detail matches your Philippine QR quote. Nothing was altered—safe to approve.
        </p>
      </div>
    );
  }

  const pair = resolveTamperPair(audit, tamper);
  return (
    <div className="rounded-xl border border-rose-300 bg-rose-50 p-4">
      <div className="flex items-start gap-2.5 text-sm font-semibold text-rose-950">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
        <span>Withdrawal Blocked! Someone tampered with the Order ID. Your money is safe.</span>
      </div>
      {pair.expected && pair.actual && (
        <OrderIdDiffBox expected={pair.expected} actual={pair.actual} />
      )}
    </div>
  );
}

function RuleStatusIcon({ status }: { status: "pass" | "fail" | "pending" }) {
  if (status === "pass") return <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />;
  if (status === "fail") return <ShieldAlert className="h-4 w-4 shrink-0 text-rose-600" />;
  return <Shield className="h-4 w-4 shrink-0 text-neutral-300" />;
}

function SafetyRuleTile({ rule, check }: { rule: PolicyRuleMeta; check?: GaianCheckUi }) {
  const status = !check ? "pending" : check.passed ? "pass" : "fail";
  const styles = RULE_STYLES[status];

  return (
    <div className={`rounded-xl border p-3 transition ${styles.card}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <RuleStatusIcon status={status} />
          <span className="truncate text-xs font-semibold text-[#0A0A0A]">{rule.title}</span>
        </div>
        <span
          className={`shrink-0 whitespace-nowrap rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${styles.pill}`}
        >
          {styles.label}
        </span>
      </div>
      <p className="mt-1.5 text-[11px] leading-relaxed text-[#52525B]">
        {status === "fail"
          ? "Mismatch caught — Order ID did not match your payout quote."
          : rule.description}
      </p>
    </div>
  );
}

function SafetyTestButtons(props: {
  busyMode: "verify" | "tamper" | null;
  onVerifyClean: () => void;
  onSimulateTamper: () => void;
}) {
  const busy = Boolean(props.busyMode);
  const VerifyIcon = props.busyMode === "verify" ? Loader2 : ShieldCheck;
  const TamperIcon = props.busyMode === "tamper" ? Loader2 : ShieldAlert;

  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
      <button
        type="button"
        onClick={props.onVerifyClean}
        disabled={busy}
        className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#FA5D19] px-4 py-2.5 text-xs font-semibold text-white shadow-[0_1px_2px_rgba(250,93,25,0.35),0_8px_18px_-8px_rgba(250,93,25,0.55)] transition hover:bg-[#E04D0E] disabled:opacity-60"
      >
        <VerifyIcon className={`h-4 w-4 ${props.busyMode === "verify" ? "animate-spin" : ""}`} />
        <span>
          {props.busyMode === "verify" ? "Checking 6 Rules..." : "Test Clean Withdrawal (Safe)"}
        </span>
      </button>
      <button
        type="button"
        onClick={props.onSimulateTamper}
        disabled={busy}
        className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
      >
        <TamperIcon className={`h-4 w-4 ${props.busyMode === "tamper" ? "animate-spin" : ""}`} />
        <span>
          {props.busyMode === "tamper"
            ? "Simulating Attack..."
            : "Simulate Hacker Attack (Swap Order ID)"}
        </span>
      </button>
    </div>
  );
}

export function SecurityPolicyCard(props: SecurityPolicyCardProps) {
  const audit = props.result?.audit;

  return (
    <section className="space-y-4 rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-card">
      <div className="border-b border-dashed border-neutral-200 pb-3">
        <h2 className="text-sm font-semibold text-[#0A0A0A]">
          Built-In Safety Guard (6 Rules Checked Before Signing)
        </h2>
        <p className="mt-0.5 text-xs text-[#52525B]">
          Run a clean withdrawal to see all 6 checks pass, then simulate a hacked Order ID swap.
        </p>
      </div>
      <SafetyTestButtons
        busyMode={props.busyMode}
        onVerifyClean={props.onVerifyClean}
        onSimulateTamper={props.onSimulateTamper}
      />
      {audit && <SafetyOutcomeBanner audit={audit} tamper={props.result?.tamper} />}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {POLICY_RULES.map((rule) => (
          <SafetyRuleTile key={rule.key} rule={rule} check={audit?.checks[rule.key]} />
        ))}
      </div>
    </section>
  );
}
