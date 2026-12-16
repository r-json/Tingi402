export type ConsoleModuleId = "x402" | "sla-escrow" | "cashout";

export interface RawProofSection {
  id: string;
  title: string;
  badge?: string;
  content: string;
  defaultOpen?: boolean;
}

export interface RawProofHeaderBadge {
  label: string;
  detail?: string;
  href?: string;
  linkText?: string;
}

export interface RawProofBundle {
  summary: string;
  headerBadge?: RawProofHeaderBadge;
  sections: RawProofSection[];
}

export interface WorkbenchLogToken {
  text: string;
  pill?: boolean;
}

export interface WorkbenchEventItem {
  id: string;
  badge: string;
  tone: "emerald" | "amber" | "rose" | "neutral";
  tokens: readonly WorkbenchLogToken[];
  meta?: string;
  explorerUrl?: string;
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
    tagline: "See how a customer unlocks your API",
    priceUsd: "0.01",
  },
  {
    id: "sla-escrow",
    stepNumber: 2,
    shortTitle: "Step 2: Protect $1.00 Job",
    tagline: "Test what happens if your server crashes",
    priceUsd: "1.00",
  },
  {
    id: "cashout",
    stepNumber: 3,
    shortTitle: "Step 3: Cash Out Locally",
    tagline: "Withdraw via Gaian v2 (APAC & LatAm) & block hacks",
    priceUsd: "5.00",
  },
] as const;
