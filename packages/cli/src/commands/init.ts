import fs from "node:fs";
import path from "node:path";

const ENV_TEMPLATE = `# Tingi402 — Stellar Testnet Configuration
NEXT_PUBLIC_STELLAR_NETWORK=stellar:testnet
STELLAR_RPC_URL=https://soroban-testnet.stellar.org
X402_FACILITATOR_URL=https://channels.openzeppelin.com/x402/testnet
X402_FACILITATOR_API_KEY=
TINGI402_PAY_TO=
DEMO_CLIENT_SECRET=
NEXT_PUBLIC_TRUSTLESS_WORK_API_URL=https://dev.api.trustlesswork.com
NEXT_PUBLIC_TRUSTLESS_WORK_API_KEY=
TRUSTLESS_WORK_ARBITER_SECRET=
NEXT_PUBLIC_CAVOS_APP_ID=
GAIAN_API_KEY=
GAIAN_API_SECRET=
`;

const SAMPLE_ROUTE_TEMPLATE = `import { withTingi402 } from "@tingi402/middleware/next";

export const POST = withTingi402(
  {
    mode: "x402",
    priceUsd: "0.01",
    payTo: process.env.TINGI402_PAY_TO!,
    network: "stellar:testnet",
    description: "Paid Tingi402 API Route ($0.01 USDC)",
  },
  async (req, ctx) => {
    const body = await req.json().catch(() => ({}));
    return Response.json({
      ok: true,
      received: body,
      txHash: ctx.payment.txHash,
      explorerUrl: ctx.payment.explorerUrl,
    });
  }
);
`;

function writeTemplateFile(filePath: string, content: string, force: boolean): string {
  if (fs.existsSync(filePath) && !force) {
    return `SKIPPED (already exists — pass --force to overwrite): ${filePath}`;
  }
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, "utf8");
  return `CREATED: ${filePath}`;
}

export function runInitCommand(options: { dir: string; force?: boolean }): void {
  const targetDir = path.resolve(process.cwd(), options.dir);
  const envPath = path.join(targetDir, ".env.tingi402.example");
  const routePath = path.join(targetDir, "tingi402-sample-route.ts");

  console.log("\n=== Tingi402 Init ===");
  console.log(" ", writeTemplateFile(envPath, ENV_TEMPLATE, Boolean(options.force)));
  console.log(" ", writeTemplateFile(routePath, SAMPLE_ROUTE_TEMPLATE, Boolean(options.force)));
  console.log("\nNext steps:");
  console.log("  1. Copy .env.tingi402.example -> .env and add your Stellar Testnet keys.");
  console.log(
    "  2. Run `tingi402 status` to verify Horizon balances and live Reflector XLM/USD.\n"
  );
}
