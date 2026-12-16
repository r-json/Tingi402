import { getProviderReliability } from "@tingi402/middleware";
import { getPlaygroundServerConfig } from "@/lib/tingi-server";

export const dynamic = "force-dynamic";

export async function GET(req: Request): Promise<Response> {
  const cfg = getPlaygroundServerConfig();
  const requested = new URL(req.url).searchParams.get("provider")?.trim();
  const provider = requested || cfg.payTo;

  if (!provider) {
    return Response.json(
      { ok: false, error: "provider_not_configured", message: "TINGI402_PAY_TO is not set." },
      { status: 503 }
    );
  }

  try {
    const stats = await getProviderReliability(provider, {
      contractId: cfg.slaRegistryContractId,
      rpcUrl: cfg.rpcUrl,
      network: cfg.network,
    });
    return Response.json({ ok: true, stats }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return Response.json(
      {
        ok: false,
        error: "sla_registry_query_error",
        message: error instanceof Error ? error.message : String(error),
      },
      { status: 502 }
    );
  }
}
