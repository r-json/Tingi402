export type SnippetMode = "x402" | "sla-escrow" | "cashout";
export type SnippetTarget = "nextjs" | "express" | "cli";

export interface SnippetParams {
  mode: SnippetMode;
  target: SnippetTarget;
  priceUsd: string;
  payTo: string;
  network: string;
  slaTimeoutMs: number;
}

function buildCashoutSnippet(target: SnippetTarget): string {
  if (target === "cli") {
    return `# Sweep earned Testnet USDC to PH QRPh / GCash via Gaian v2
# Protected by strict 6-point anti-blind-signing XDR verification
pnpm tingi402 cashout \\
  --qr "00020101021227..." \\
  --amount 5.00 \\
  --country PH`;
  }

  return `import { verifyGaianStellarTx } from "@tingi402/middleware";

// Hard Security Rule: NEVER blind-sign Gaian deposit XDRs
const audit = verifyGaianStellarTx(gaianOrder.unsignedXdr, {
  expectedPayer: sellerAddress,
  expectedDepositAddress: gaianOrder.depositAddress,
  expectedAssetCode: "USDC",
  expectedAmount: "5.0000000",
  expectedMemoText: gaianOrder.memo,
});

if (!audit.ok) throw new Error(\`Blocked blind-sign: \${audit.failures.join(", ")}\`);`;
}

function buildExpressSnippet(params: SnippetParams, routeName: string): string {
  const formattedPayTo = params.payTo ? `"${params.payTo}"` : "process.env.TINGI402_PAY_TO!";
  const slaLine =
    params.mode === "sla-escrow" ? `\n      slaTimeoutMs: ${params.slaTimeoutMs},` : "";

  return `import express from "express";
import { withTingi402Express } from "@tingi402/middleware/express";

const app = express();
app.use(express.json());

app.post(
  "${routeName}",
  withTingi402Express(
    {
      mode: "${params.mode}",
      priceUsd: "${params.priceUsd}",
      payTo: ${formattedPayTo},
      network: "${params.network}",${slaLine}
    },
    async (req, res, ctx) => {
      res.json({ ok: true, txHash: ctx.payment.txHash });
    }
  )
);`;
}

function buildNextSnippet(params: SnippetParams): string {
  const formattedPayTo = params.payTo ? `"${params.payTo}"` : "process.env.TINGI402_PAY_TO!";
  const slaLine = params.mode === "sla-escrow" ? `\n    slaTimeoutMs: ${params.slaTimeoutMs},` : "";

  return `import { withTingi402 } from "@tingi402/middleware/next";

export const POST = withTingi402(
  {
    mode: "${params.mode}",
    priceUsd: "${params.priceUsd}",
    payTo: ${formattedPayTo},
    network: "${params.network}",${slaLine}
  },
  async (req, ctx) => {
    // ctx.payment includes verified txHash, payer, mode & explorerUrl
    return Response.json({
      ok: true,
      txHash: ctx.payment.txHash,
      explorerUrl: ctx.payment.explorerUrl,
    });
  }
);`;
}

export function buildCodeSnippet(params: SnippetParams): string {
  if (params.mode === "cashout") {
    return buildCashoutSnippet(params.target);
  }
  const routeName = params.mode === "sla-escrow" ? "/api/demo/async-job" : "/api/demo/receipt-ocr";

  if (params.target === "cli") {
    return `# Auto-pay any Tingi402 endpoint from your terminal or AI agent
pnpm tingi402 call \\
  --url https://tingi402.vercel.app${routeName} \\
  --method POST \\
  --data '{"receiptText":"JOLLIBEE BGC TOTAL PHP 245.00"}'`;
  }
  return params.target === "express"
    ? buildExpressSnippet(params, routeName)
    : buildNextSnippet(params);
}
