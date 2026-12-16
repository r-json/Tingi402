import type { WorkbenchEventItem } from "../console/types";
import { STEP_LABELS, type SlaDemoOutcome, type SlaEscrowDemoResponse } from "./types";

function buildIdleSlaEvents(outcome: SlaDemoOutcome, batchName: string): WorkbenchEventItem[] {
  const isCrash = outcome === "crash";
  return [
    {
      id: "sla-ready-1",
      badge: "Ready",
      tone: "amber",
      tokens: [
        { text: "Hold" },
        { text: "$1.00", pill: true },
        { text: "in" },
        { text: "Safe Escrow Vault", pill: true },
        { text: "for" },
        { text: batchName || "PH-BIR-Q4-Receipts-Batch", pill: true },
      ],
    },
    {
      id: "sla-ready-2",
      badge: isCrash ? "500 Refund" : "200 Payout",
      tone: isCrash ? "rose" : "emerald",
      tokens: isCrash
        ? [
            { text: "On server crash" },
            { text: "HTTP 500", pill: true },
            { text: "auto-refund" },
            { text: "$1.00 to Caller", pill: true },
          ]
        : [
            { text: "On delivery" },
            { text: "HTTP 200 OK", pill: true },
            { text: "release" },
            { text: "+$1.00 to You", pill: true },
          ],
      meta: "Click Run Simulation on the left to execute live",
    },
  ];
}

function buildRunningSlaEvents(batchName: string): WorkbenchEventItem[] {
  return [
    {
      id: "sla-running",
      badge: "Running",
      tone: "amber",
      tokens: [
        { text: "Executing live vault lifecycle for" },
        { text: batchName || "PH-BIR-Q4-Receipts-Batch", pill: true },
        { text: "on" },
        { text: "Stellar Testnet", pill: true },
      ],
      meta: "Deploying vault, funding $1.00, and verifying server response (~25s)",
    },
  ];
}

function resolveStepTone(stepName: string): "emerald" | "amber" | "rose" {
  if (stepName === "start-dispute") return "rose";
  if (stepName === "deploy" || stepName === "fund") return "amber";
  return "emerald";
}

function resolveStepBadge(stepName: string): string {
  if (stepName === "deploy") return "Vault Created";
  if (stepName === "fund") return "Locked $1.00";
  if (stepName === "change-milestone-status") return "200 OK";
  if (stepName === "approve-milestone") return "Verified";
  if (stepName === "release-funds") return "Paid +$1.00";
  if (stepName === "start-dispute") return "500 Crash";
  if (stepName === "resolve-dispute") return "Refunded";
  if (stepName === "anchor-sla-registry") return "Soroban SLA";
  return stepName;
}

export function buildSlaWorkbenchEvents(params: {
  outcome: SlaDemoOutcome;
  batchName: string;
  running: boolean;
  result: SlaEscrowDemoResponse | null;
}): WorkbenchEventItem[] {
  if (params.running) return buildRunningSlaEvents(params.batchName);
  if (!params.result) return buildIdleSlaEvents(params.outcome, params.batchName);

  return params.result.steps.map((step, idx) => {
    const meta = STEP_LABELS[step.step];
    return {
      id: `sla-step-${idx}-${step.txHash}`,
      badge: resolveStepBadge(step.step),
      tone: resolveStepTone(step.step),
      tokens: [
        { text: meta ? meta.title : step.step },
        { text: `${step.txHash.slice(0, 8)}...`, pill: true },
      ],
      meta: meta?.detail ?? step.message,
      explorerUrl: step.explorerUrl,
    };
  });
}
