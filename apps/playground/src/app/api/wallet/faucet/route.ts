import { StrKey } from "@stellar/stellar-sdk";
import { fetchHorizonAccountSummary, getPlaygroundServerConfig } from "@/lib/tingi-server";

export const dynamic = "force-dynamic";

const FRIENDBOT_URL = "https://friendbot.stellar.org";

async function fundViaFriendbot(address: string): Promise<{ funded: boolean; note: string }> {
  const res = await fetch(`${FRIENDBOT_URL}/?addr=${encodeURIComponent(address)}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (res.ok) return { funded: true, note: "Funded 10,000 Testnet XLM via Stellar Friendbot." };

  const text = await res.text().catch(() => "");
  if (text.includes("createAccountAlreadyExist") || text.includes("already funded")) {
    return { funded: true, note: "Account is already funded on Stellar Testnet." };
  }
  throw new Error(`Friendbot error (${res.status}): ${text.slice(0, 180)}`);
}

export async function POST(req: Request): Promise<Response> {
  const cfg = getPlaygroundServerConfig();
  if (cfg.network !== "stellar:testnet") {
    return Response.json(
      { ok: false, error: "faucet_testnet_only", message: "Friendbot is Testnet-only." },
      { status: 400 }
    );
  }

  const body = (await req.json().catch(() => ({}))) as { address?: string };
  const address = typeof body.address === "string" ? body.address.trim() : "";
  if (!StrKey.isValidEd25519PublicKey(address)) {
    return Response.json(
      { ok: false, error: "invalid_stellar_address", message: "Valid Stellar G... key required." },
      { status: 400 }
    );
  }

  try {
    const result = await fundViaFriendbot(address);
    const account = await fetchHorizonAccountSummary(address);
    return Response.json({ ok: true, ...result, account });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return Response.json({ ok: false, error: "friendbot_failed", message }, { status: 502 });
  }
}
