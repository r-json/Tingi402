export type ConsoleModuleId = "x402" | "sla-escrow" | "cashout";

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

export type CompletedStepsMap = Record<ConsoleModuleId, boolean>;

export interface StoryStepMeta {
  id: ConsoleModuleId;
  stepNumber: 1 | 2 | 3;
  shortTitle: string;
  tagline: string;
  priceUsd: string;
}

export const STORY_STEPS: readonly StoryStepMeta[] = [
  {
    id: "x402",
    stepNumber: 1,
    shortTitle: "Step 1: Earn $0.01 / Call",
    tagline: "Lock your API behind a 1-cent paywall",
    priceUsd: "0.01",
  },
  {
    id: "sla-escrow",
    stepNumber: 2,
    shortTitle: "Step 2: Protect $1.00 Job",
    tagline: "Pay on success or auto-refund on crash",
    priceUsd: "1.00",
  },
  {
    id: "cashout",
    stepNumber: 3,
    shortTitle: "Step 3: Cash Out to PHP",
    tagline: "GCash / QRPh payout with hack check",
    priceUsd: "5.00",
  },
] as const;
