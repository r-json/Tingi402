"use client";

import { CheckCircle2, Loader2, ShieldAlert, ShieldCheck, Terminal, XCircle } from "lucide-react";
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
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
        <div className="flex items-center gap-2 font-semibold">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          <span>6/6 Checks Passed — Approved for Signing</span>
        </div>
        <span className="font-mono text-[11px] text-emerald-700">
          {audit.operationCount} op · {audit.operationType ?? "payment"}
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
      <div className="flex items-center gap-2 font-semibold">
        <ShieldAlert className="h-4 w-4 text-rose-600" />
        <span>Signing Halted — Policy Violation</span>
      </div>
      <span className="rounded-full border border-rose-200 bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-rose-700">
        {audit.failures.length}/6 Failed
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
    <div className="mt-2 grid grid-cols-1 gap-1.5 rounded-md border border-rose-200 bg-white p-2 font-mono text-[11px] sm:grid-cols-2">
      <div className="truncate text-slate-600" title={check.expected}>
        <span className="font-sans text-[10px] font-semibold uppercase text-slate-400">
          Expected:{" "}
        </span>
        {check.expected}
      </div>
      <div className="truncate font-semibold text-rose-700" title={check.actual}>
        <span className="font-sans text-[10px] font-semibold uppercase text-rose-500">
          Tampered:{" "}
        </span>
        {check.actual}
      </div>
    </div>
  );
}

function RuleStatusIcon({ status }: { status: "pass" | "fail" | "pending" }) {
  if (status === "pass") return <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />;
  if (status === "fail") return <XCircle className="h-4 w-4 shrink-0 text-rose-600" />;
  return <span className="h-2 w-2 shrink-0 rounded-full bg-slate-300" />;
}

function RuleStatusPill({ status }: { status: "pass" | "fail" | "pending" }) {
  const styles = {
    pass: { label: "PASS", cls: "border-emerald-200 bg-emerald-50 text-emerald-700" },
    fail: { label: "VIOLATION", cls: "border-rose-200 bg-rose-100 text-rose-700" },
    pending: { label: "PENDING", cls: "border-slate-200 bg-slate-50 text-slate-500" },
  }[status];

  return (
    <span
      className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${styles.cls}`}
    >
      {styles.label}
    </span>
  );
}

function PolicyRuleRow({ rule, check }: { rule: PolicyRuleMeta; check?: GaianCheckUi }) {
  const status = !check ? "pending" : check.passed ? "pass" : "fail";
  const rowCls = status === "fail" ? "bg-rose-50/80" : "bg-white hover:bg-slate-50/60";
  const titleCls = status === "fail" ? "text-rose-900" : "text-slate-900";

  return (
    <div className={`px-4 py-3 transition ${rowCls}`}>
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
        <p className="mt-0.5 pl-4 text-xs text-slate-500">{rule.description}</p>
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
        className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
      >
        <VerifyIcon className={`h-4 w-4 ${busyMode === "verify" ? "animate-spin" : ""}`} />
        {busyMode === "verify" ? "Verifying 6 Checks..." : "Verify Clean Payout"}
      </button>
      <button
        type="button"
        onClick={onSimulateTamper}
        disabled={busy}
        className="inline-flex items-center justify-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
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
    <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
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
            className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline"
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

      <div className="divide-y divide-slate-100 overflow-hidden rounded-lg border border-slate-200">
        {POLICY_RULES.map((rule) => (
          <PolicyRuleRow key={rule.key} rule={rule} check={audit?.checks[rule.key]} />
        ))}
      </div>
    </section>
  );
}
