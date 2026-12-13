"use client";

import { Loader2, Shield, ShieldAlert, ShieldCheck, Terminal } from "lucide-react";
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
  onOpenRawProof: () => void;
}

function PolicyVerdictBanner({ audit }: { audit: GaianAuditUi }) {
  if (audit.ok) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-[#ECFDF5] px-4 py-3 text-xs text-emerald-900">
        <div className="flex items-center gap-2 font-semibold">
          <ShieldCheck className="h-4 w-4 text-[#059669]" />
          <span>6/6 Security Invariants Passed — Approved for Signing</span>
        </div>
        <span className="whitespace-nowrap font-mono text-[11px] font-medium text-[#059669]">
          {audit.operationCount} op · {audit.operationType ?? "payment"}
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-200 bg-[#FFF1F2] px-4 py-3 text-xs text-rose-900">
      <div className="flex items-center gap-2 font-semibold">
        <ShieldAlert className="h-4 w-4 text-[#E11D48]" />
        <span>Signing Halted — Anti-Blind-Signing Policy Violation</span>
      </div>
      <span className="whitespace-nowrap rounded-full border border-rose-200 bg-white px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#E11D48]">
        {audit.failures.length}/6 Blocked
      </span>
    </div>
  );
}

function PolicyValueDiff({ check }: { check: GaianCheckUi }) {
  if (check.passed) {
    return (
      <div className="mt-1 truncate font-mono text-[11px] text-slate-500" title={check.actual}>
        {check.actual}
      </div>
    );
  }

  return (
    <div className="mt-2 grid grid-cols-1 gap-2 rounded-lg border border-rose-200 bg-white p-2.5 font-mono text-[11px] shadow-2xs sm:grid-cols-2">
      <div className="min-w-0 rounded border border-slate-200/80 bg-[#F5F7FA] px-2.5 py-1.5">
        <div className="font-sans text-[10px] font-semibold uppercase tracking-wide text-slate-400">
          Expected Value
        </div>
        <div className="mt-0.5 truncate text-slate-800" title={check.expected}>
          {check.expected}
        </div>
      </div>
      <div className="min-w-0 rounded border border-rose-200 bg-[#FFF1F2] px-2.5 py-1.5">
        <div className="font-sans text-[10px] font-semibold uppercase tracking-wide text-[#E11D48]">
          Detected in XDR
        </div>
        <div className="mt-0.5 truncate font-semibold text-rose-800" title={check.actual}>
          {check.actual}
        </div>
      </div>
    </div>
  );
}

function RuleStatusIcon({ status }: { status: "pass" | "fail" | "pending" }) {
  if (status === "pass") return <ShieldCheck className="h-4 w-4 shrink-0 text-[#059669]" />;
  if (status === "fail") return <ShieldAlert className="h-4 w-4 shrink-0 text-[#E11D48]" />;
  return <Shield className="h-4 w-4 shrink-0 text-slate-300" />;
}

function RuleStatusPill({ status }: { status: "pass" | "fail" | "pending" }) {
  const styles = {
    pass: { label: "PASS", cls: "border-emerald-200 bg-[#ECFDF5] text-[#059669]" },
    fail: { label: "BLOCKED", cls: "border-rose-200 bg-[#FFF1F2] text-[#E11D48]" },
    pending: { label: "PENDING", cls: "border-slate-200 bg-slate-50 text-slate-500" },
  }[status];

  return (
    <span
      className={`whitespace-nowrap rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${styles.cls}`}
    >
      {styles.label}
    </span>
  );
}

function PolicyRuleRow({ rule, check }: { rule: PolicyRuleMeta; check?: GaianCheckUi }) {
  const status = !check ? "pending" : check.passed ? "pass" : "fail";
  const stripCls = {
    pass: "border-l-[#059669] bg-white hover:bg-slate-50/70",
    fail: "border-l-[#E11D48] bg-[#FFF1F2]/75",
    pending: "border-l-slate-200 bg-white hover:bg-slate-50/60",
  }[status];
  const titleCls = status === "fail" ? "text-rose-950" : "text-slate-950";

  return (
    <div className={`border-l-[3px] px-4 py-3 transition ${stripCls}`}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <RuleStatusIcon status={status} />
          <span className={`text-xs font-semibold ${titleCls}`}>{rule.title}</span>
        </div>
        <RuleStatusPill status={status} />
      </div>
      {check ? (
        <div className="pl-6">
          <PolicyValueDiff check={check} />
        </div>
      ) : (
        <p className="mt-0.5 pl-6 text-xs text-slate-500">{rule.description}</p>
      )}
    </div>
  );
}

function PolicyActionRow({
  busyMode,
  onVerifyClean,
  onSimulateTamper,
}: {
  busyMode: "verify" | "tamper" | null;
  onVerifyClean: () => void;
  onSimulateTamper: () => void;
}) {
  const busy = Boolean(busyMode);
  const VerifyIcon = busyMode === "verify" ? Loader2 : ShieldCheck;
  const TamperIcon = busyMode === "tamper" ? Loader2 : ShieldAlert;

  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
      <button
        type="button"
        onClick={onVerifyClean}
        disabled={busy}
        className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white shadow-[0_1px_2px_rgba(37,99,235,0.25),0_6px_16px_-6px_rgba(37,99,235,0.45)] transition hover:bg-[#1D4ED8] disabled:opacity-50"
      >
        <VerifyIcon className={`h-4 w-4 ${busyMode === "verify" ? "animate-spin" : ""}`} />
        {busyMode === "verify" ? "Verifying 6 Checks..." : "Verify Clean Payout"}
      </button>
      <button
        type="button"
        onClick={onSimulateTamper}
        disabled={busy}
        className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-rose-200 bg-[#FFF1F2] px-4 py-2.5 text-xs font-semibold text-[#E11D48] transition hover:bg-rose-100 disabled:opacity-50"
      >
        <TamperIcon className={`h-4 w-4 ${busyMode === "tamper" ? "animate-spin" : ""}`} />
        {busyMode === "tamper" ? "Simulating Tamper..." : "Simulate Memo Tamper"}
      </button>
    </div>
  );
}

export function SecurityPolicyCard(props: SecurityPolicyCardProps) {
  const audit = props.result?.audit;

  return (
    <section className="space-y-4 rounded-xl border border-slate-900/[0.08] bg-white p-5 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-950">
            Step 2 · 6-Point Anti-Blind-Signing Security Policy
          </h2>
          <p className="text-xs text-slate-500">
            Decodes candidate Stellar XDR and enforces all 6 invariants before any key signs.
          </p>
        </div>
        {audit && (
          <button
            type="button"
            onClick={props.onOpenRawProof}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] hover:underline"
          >
            <Terminal className="h-4 w-4" />
            Raw XDR
          </button>
        )}
      </div>

      <PolicyActionRow
        busyMode={props.busyMode}
        onVerifyClean={props.onVerifyClean}
        onSimulateTamper={props.onSimulateTamper}
      />

      {audit && <PolicyVerdictBanner audit={audit} />}

      <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-900/[0.08]">
        {POLICY_RULES.map((rule) => (
          <PolicyRuleRow key={rule.key} rule={rule} check={audit?.checks[rule.key]} />
        ))}
      </div>
    </section>
  );
}
