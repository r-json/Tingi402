import type { Metadata } from "next";
import { PlaygroundShell } from "@/components/PlaygroundShell";
import type { ConsoleModuleId } from "@/components/console/types";

export const metadata: Metadata = {
  title: "Tingi402 Live Demo — ReceiptAI Manila Simulator",
  description:
    "Run a live 3-step indie API business on Stellar Testnet: earn $0.01 per request, auto-refund a crashed $1.00 job, and block a tampered local QR payout (PHP, BRL, COP, ARS, THB).",
};

function resolveInitialModule(params: { step?: string; tab?: string }): ConsoleModuleId {
  if (params.step === "2" || params.tab === "sla" || params.tab === "sla-escrow") {
    return "sla-escrow";
  }
  if (params.step === "3" || params.tab === "cashout") {
    return "cashout";
  }
  return "x402";
}

export default async function ConsolePage({
  searchParams,
}: {
  searchParams: Promise<{ step?: string; tab?: string }>;
}) {
  const params = await searchParams;
  return <PlaygroundShell initialModule={resolveInitialModule(params)} />;
}
