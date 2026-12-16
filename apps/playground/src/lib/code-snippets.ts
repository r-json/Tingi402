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

export const INSTALL_CMD = "pnpm add @tingi402/middleware";

export function getSnippetFilename(mode: SnippetMode, target: SnippetTarget): string {
  if (target === "cli") return "terminal";
  if (mode === "cashout") return "lib/check-payout.ts";
  if (target === "express") return "src/server.ts";
  return mode === "sla-escrow" ? "app/api/batch-ocr/route.ts" : "app/api/scan-receipt/route.ts";
}

function buildCashoutSnippet(target: SnippetTarget): string {
  if (target === "cli") {
    return `# Withdraw USDC earnings via Gaian v2 (PH, BR, CO, AR, TH)
# Checks 6 safety rules before confirming
pnpm tingi402 cashout \\
  --qr "00020101021127..." \\
  --amount 5.00 \\
  --country PH   # or BR, CO, AR, TH`;
  }

  return `import {
  verifyGaianStellarTx,
} from "@tingi402/middleware";

// Block tampered payouts before signing
const check = verifyGaianStellarTx(
  order.unsignedXdr,
  {
    expectedPayer: sellerWallet,
    expectedDepositAddress: order.deposit,
    expectedAssetCode: "USDC",
    expectedAmount: "5.0000000",
    expectedMemoText: order.memo,
  }
);

if (!check.ok) {
  throw new Error(check.failures.join(", "));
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
        receiptId: ctx.payment.txHash,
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
    // Payment verified automatically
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
    if (params.mode === "x402") {
      return `# Autonomous AI Agent: check Soroban SLA + Reflector + settle $0.01 (0 XLM gas)
pnpm tingi402 agent-check \\
  https://tingi402.vercel.app/api/demo/receipt-ocr \\
  --max-usd 0.05 \\
  --min-uptime-bps 5000`;
    }
    return `# Auto-pay from CLI or any AI agent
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
