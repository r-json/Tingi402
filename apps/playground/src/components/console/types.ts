export type ConsoleModuleId = "x402" | "sla-escrow" | "cashout";

export type InspectorTab = "sdk" | "proof";

export interface RawProofSection {
  id: string;
  title: string;
  badge?: string;
  content: string;
  defaultOpen?: boolean;
}

export interface RawProofBundle {
  summary: string;
  sections: RawProofSection[];
}

export interface NetworkHealthState {
  stellarOk: boolean;
  reflectorOk: boolean;
  gaianOk: boolean;
}

export interface WorkflowNavMeta {
  id: ConsoleModuleId;
  title: string;
  subtitle: string;
  priceUsd: string;
}

export const WORKFLOW_NAV_ITEMS: readonly WorkflowNavMeta[] = [
  {
    id: "x402",
    title: "Pay-Per-Call (x402)",
    subtitle: "$0.01 instant API settlement",
    priceUsd: "0.01",
  },
  {
    id: "sla-escrow",
    title: "SLA Escrow",
    subtitle: "$1.00 crash-proof async jobs",
    priceUsd: "1.00",
  },
  {
    id: "cashout",
    title: "QRPh Cash-Out",
    subtitle: "Local fiat & signing firewall",
    priceUsd: "5.00",
  },
] as const;
