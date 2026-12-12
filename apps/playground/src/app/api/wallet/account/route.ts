import { StrKey } from "@stellar/stellar-sdk";
import { fetchHorizonAccountSummary } from "@/lib/tingi-server";

export const dynamic = "force-dynamic";

export async function GET(req: Request): Promise<Response> {
  const { searchParams } = new URL(req.url);
  const address = searchParams.get("address")?.trim() ?? "";

  if (!StrKey.isValidEd25519PublicKey(address)) {
    return Response.json(
      { ok: false, error: "invalid_stellar_address", message: "Valid Stellar G... key required." },
      { status: 400 }
    );
  }

  const account = await fetchHorizonAccountSummary(address);
  return Response.json({ ok: true, account }, { headers: { "Cache-Control": "no-store" } });
}
