import type { Metadata } from "next";
import { PlaygroundShell } from "@/components/PlaygroundShell";
import type { ConsoleModuleId } from "@/components/console/types";

export const metadata: Metadata = {
  title: "Tingi402 Console — Live Stellar Testnet Playground",
  description:
    "Execute live Stellar x402 micropayments, Trustless Work SLA escrow release/refund flows, and Gaian v2 QRPh anti-blind-signing checks.",
};

function resolveInitialModule(tab?: string): ConsoleModuleId {
  if (tab === "sla" || tab === "sla-escrow") return "sla-escrow";
  if (tab === "cashout") return "cashout";
  return "x402";
}

export default async function ConsolePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const params = await searchParams;
  return <PlaygroundShell initialModule={resolveInitialModule(params.tab)} />;
}
