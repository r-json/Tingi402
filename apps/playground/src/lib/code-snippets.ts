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

export const INSTALL_CMD = "pnpm add @tingi402/middleware @x402/stellar @x402/core";

export function getSnippetFilename(mode: SnippetMode, target: SnippetTarget): string {
  if (target === "cli") return "terminal";
  if (mode === "cashout") return "lib/verify-gaian.ts";
  if (target === "express") return "src/server.ts";
  return mode === "sla-escrow" ? "app/api/async-job/route.ts" : "app/api/receipt-ocr/route.ts";
}

function buildCashoutSnippet(target: SnippetTarget): string {
  if (target === "cli") {
    return `# Sweep USDC to PH QRPh / GCash via Gaian v2
# Enforces 6-point anti-blind-sign XDR guard
pnpm tingi402 cashout \\
  --qr "00020101021127..." \\
  --amount 5.00 \\
  --country PH`;
  }

  return `import {
  verifyGaianStellarTx,
} from "@tingi402/middleware";

// Never blind-sign Gaian deposit XDRs
const audit = verifyGaianStellarTx(
  order.unsignedXdr,
  {
    expectedPayer: sellerAddress,
    expectedDepositAddress: order.deposit,
    expectedAssetCode: "USDC",
    expectedAmount: "5.0000000",
    expectedMemoText: order.memo,
  }
);

if (!audit.ok) {
  throw new Error(audit.failures.join(", "));
}`;
}

function buildExpressSnippet(params: SnippetParams, routeName: string): string {
  const slaLine =
    params.mode === "sla-escrow" ? `\n      slaTimeoutMs: ${params.slaTimeoutMs},` : "";

  return `import express from "express";
import {
  withTingi402Express,
} from "@tingi402/middleware/express";

const app = express();
app.use(express.json());

app.post(
  "${routeName}",
  withTingi402Express(
    {
      mode: "${params.mode}",
      priceUsd: "${params.priceUsd}",
      payTo: process.env.TINGI402_PAY_TO!,
      network: "${params.network}",${slaLine}
    },
    async (_req, res, ctx) => {
      res.json({
        ok: true,
        txHash: ctx.payment.txHash,
      });
    }
  )
);`;
}

function buildNextSnippet(params: SnippetParams): string {
  const slaLine = params.mode === "sla-escrow" ? `\n    slaTimeoutMs: ${params.slaTimeoutMs},` : "";

  return `import {
  withTingi402,
} from "@tingi402/middleware/next";

export const POST = withTingi402(
  {
    mode: "${params.mode}",
    priceUsd: "${params.priceUsd}",
    payTo: process.env.TINGI402_PAY_TO!,
    network: "${params.network}",${slaLine}
  },
  async (_req, ctx) =>
    // Verified txHash, payer & explorerUrl
    Response.json({
      ok: true,
      txHash: ctx.payment.txHash,
      explorerUrl: ctx.payment.explorerUrl,
    })
);`;
}

export function buildCodeSnippet(params: SnippetParams): string {
  if (params.mode === "cashout") {
    return buildCashoutSnippet(params.target);
  }
  const routeName = params.mode === "sla-escrow" ? "/api/demo/async-job" : "/api/demo/receipt-ocr";

  if (params.target === "cli") {
    return `# Auto-pay via CLI or AI agent
API="https://tingi402.vercel.app"
pnpm tingi402 call \\
  --url "$API${routeName}" \\
  --method POST \\
  --data '{"receiptText":"JOLLIBEE BGC"}'`;
  }
  return params.target === "express"
    ? buildExpressSnippet(params, routeName)
    : buildNextSnippet(params);
}
