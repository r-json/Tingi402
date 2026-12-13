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
    row: "border-l-[#059669] bg-white",
    pill: "border-emerald-200 bg-[#ECFDF5] text-[#059669]",
    label: "SAFE",
  },
  fail: {
    row: "border-l-[#E11D48] bg-[#FFF1F2]/75",
    pill: "border-rose-200 bg-white text-[#E11D48]",
    label: "BLOCKED",
  },
  pending: {
    row: "border-l-slate-200 bg-white",
    pill: "border-slate-200 bg-[#F8FAFC] text-slate-500",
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
    <div className="mt-3 grid grid-cols-1 gap-2 rounded-lg border border-rose-200 bg-white p-3 sm:grid-cols-2">
      <div className="min-w-0 rounded-md border border-slate-200 bg-[#F8FAFC] px-3 py-2">
        <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
          Your Real Order ID
        </div>
        <div className="mt-1 break-all font-mono text-xs font-medium text-slate-900">
          {expected}
        </div>
      </div>
      <div className="min-w-0 rounded-md border border-rose-200 bg-[#FFF1F2] px-3 py-2">
        <div className="text-[10px] font-semibold uppercase tracking-wide text-[#E11D48]">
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
      <div className="rounded-xl border border-emerald-200 bg-[#ECFDF5] p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-emerald-950">
          <ShieldCheck className="h-5 w-5 shrink-0 text-[#059669]" />
          <span>Safe to Confirm (6/6 Passed)</span>
        </div>
        <p className="mt-1 pl-7 text-xs leading-relaxed text-emerald-800">
          Every detail matches your Philippine QR payout quote. Nothing was altered—your wallet can
          approve this withdrawal safely.
        </p>
      </div>
    );
  }

  const pair = resolveTamperPair(audit, tamper);
  return (
    <div className="rounded-xl border border-rose-300 bg-[#FFF1F2] p-4">
      <div className="flex items-start gap-2.5 text-sm font-semibold text-rose-950">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#E11D48]" />
        <span>
          Transfer Blocked! Someone tampered with the Order ID before you signed. Your money is
          safe.
        </span>
      </div>
      {pair.expected && pair.actual && (
        <OrderIdDiffBox expected={pair.expected} actual={pair.actual} />
      )}
    </div>
  );
}

function RuleStatusIcon({ status }: { status: "pass" | "fail" | "pending" }) {
  if (status === "pass") return <ShieldCheck className="h-4 w-4 shrink-0 text-[#059669]" />;
  if (status === "fail") return <ShieldAlert className="h-4 w-4 shrink-0 text-[#E11D48]" />;
  return <Shield className="h-4 w-4 shrink-0 text-slate-300" />;
}

function SafetyRuleRow({ rule, check }: { rule: PolicyRuleMeta; check?: GaianCheckUi }) {
  const status = !check ? "pending" : check.passed ? "pass" : "fail";
  const styles = RULE_STYLES[status];

  return (
    <div className={`border-l-[3px] px-4 py-3 ${styles.row}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <RuleStatusIcon status={status} />
          <span className="text-xs font-semibold text-slate-950">{rule.title}</span>
        </div>
        <span
          className={`whitespace-nowrap rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${styles.pill}`}
        >
          {styles.label}
        </span>
      </div>
      <p className="mt-1 pl-6 text-xs text-slate-500">
        {status === "fail"
          ? "Mismatch detected — Order ID did not match your payout quote."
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
    <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
      <button
        type="button"
        onClick={props.onVerifyClean}
        disabled={busy}
        className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white shadow-[0_1px_2px_rgba(37,99,235,0.28),0_8px_18px_-8px_rgba(37,99,235,0.5)] transition hover:bg-[#1D4ED8] disabled:opacity-60"
      >
        <VerifyIcon className={`h-4 w-4 ${props.busyMode === "verify" ? "animate-spin" : ""}`} />
        <span>
          {props.busyMode === "verify" ? "Checking 6 Rules..." : "Test Normal Withdrawal (Safe)"}
        </span>
      </button>
      <button
        type="button"
        onClick={props.onSimulateTamper}
        disabled={busy}
        className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-rose-300 bg-[#FFF1F2] px-4 py-2.5 text-xs font-semibold text-[#E11D48] transition hover:bg-rose-100 disabled:opacity-60"
      >
        <TamperIcon className={`h-4 w-4 ${props.busyMode === "tamper" ? "animate-spin" : ""}`} />
        <span>
          {props.busyMode === "tamper"
            ? "Simulating Attack..."
            : "Test Hacker Attack (Swap Order ID)"}
        </span>
      </button>
    </div>
  );
}

export function SecurityPolicyCard(props: SecurityPolicyCardProps) {
  const audit = props.result?.audit;

  return (
    <section className="space-y-4 rounded-2xl border border-slate-900/[0.08] bg-white p-5 shadow-card sm:p-6">
      <div className="border-b border-slate-100 pb-3.5">
        <h2 className="text-sm font-semibold text-slate-950">
          Built-In Hack Protection (6 Safety Checks)
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Tingi402 inspects every withdrawal before you confirm—try both a normal payout and a
          tampered attack.
        </p>
      </div>
      <SafetyTestButtons
        busyMode={props.busyMode}
        onVerifyClean={props.onVerifyClean}
        onSimulateTamper={props.onSimulateTamper}
      />
      {audit && <SafetyOutcomeBanner audit={audit} tamper={props.result?.tamper} />}
      <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-900/[0.08]">
        {POLICY_RULES.map((rule) => (
          <SafetyRuleRow key={rule.key} rule={rule} check={audit?.checks[rule.key]} />
        ))}
      </div>
    </section>
  );
}
