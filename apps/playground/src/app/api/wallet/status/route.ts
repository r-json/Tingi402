import {
  fetchHorizonAccountSummary,
  getDemoClientPublicKey,
  getPlaygroundServerConfig,
} from "@/lib/tingi-server";

export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const cfg = getPlaygroundServerConfig();
  const buyerPublicKey = getDemoClientPublicKey();

  const [buyer, seller] = await Promise.all([
    buyerPublicKey ? fetchHorizonAccountSummary(buyerPublicKey) : Promise.resolve(null),
    cfg.payTo ? fetchHorizonAccountSummary(cfg.payTo) : Promise.resolve(null),
  ]);

  return Response.json(
    {
      ok: true,
      network: cfg.network,
      facilitatorUrl: cfg.facilitatorUrl,
      facilitatorConfigured: Boolean(cfg.facilitatorApiKey),
      cavosConfigured: Boolean(process.env.NEXT_PUBLIC_CAVOS_APP_ID?.trim()),
      usdcSac: cfg.usdcSac,
      buyer,
      seller,
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
