import { stellarExpertContractUrl } from "@tingi402/middleware";
import {
  fetchHorizonAccountSummary,
  getDemoClientPublicKey,
  getPlaygroundServerConfig,
} from "@/lib/tingi-server";

export const dynamic = "force-dynamic";

function buildStellarLabContractUrl(contractId: string, network: string): string {
  const segment = network === "stellar:pubnet" ? "mainnet" : "testnet";
  return `https://lab.stellar.org/r/${segment}/contract/${contractId}`;
}

export async function GET(): Promise<Response> {
  const cfg = getPlaygroundServerConfig();
  const buyerPublicKey = getDemoClientPublicKey();
  const registryId = cfg.slaRegistryContractId ?? null;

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
      slaRegistryContractId: registryId,
      slaRegistryExplorerUrl: registryId ? stellarExpertContractUrl(registryId, cfg.network) : null,
      slaRegistryLabUrl: registryId ? buildStellarLabContractUrl(registryId, cfg.network) : null,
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
