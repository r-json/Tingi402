import { Command } from "commander";
import { runAgentCheckCommand } from "./commands/agent-check.js";
import { runCallCommand } from "./commands/call.js";
import { runCashoutCommand } from "./commands/cashout.js";
import { runInitCommand } from "./commands/init.js";
import { runStatusCommand } from "./commands/status.js";

const program = new Command();

program
  .name("tingi402")
  .description("Tingi402 CLI — Stellar x402 micropayments, Reflector pricing & Gaian QR cash-out")
  .version("0.1.0");

program
  .command("init")
  .description("Scaffold a Tingi402 .env template and 5-line sample paid route")
  .option("-d, --dir <path>", "Target directory", ".")
  .option("-f, --force", "Overwrite existing scaffolded files", false)
  .action((opts: { dir: string; force?: boolean }) => runInitCommand(opts));

program
  .command("status")
  .description("Check Stellar Testnet USDC/XLM balances and live Reflector SEP-40 XLM/USD price")
  .action(() => runStatusCommand());

program
  .command("call")
  .description("Call any Tingi402 x402 endpoint with automatic Stellar Soroban micropayment")
  .requiredOption("-u, --url <url>", "Target Tingi402 API endpoint URL")
  .option("-m, --method <method>", "HTTP method", "POST")
  .option("-d, --data <json>", "JSON request body")
  .option("--max-usd <amount>", "Maximum USD spend guard", "0.10")
  .action((opts: { url: string; method: string; data?: string; maxUsd: string }) =>
    runCallCommand(opts)
  );

program
  .command("cashout")
  .description("Parse PH QRPh/GCash via Gaian v2, fetch live FX, and run 6-point XDR audit")
  .option("--qr <string>", "EMVCo QRPh / GCash QR string (defaults to sample PH QR)")
  .option("-a, --amount <usdc>", "USDC amount to cash out", "5.00")
  .option("-c, --country <iso2>", "Country code", "PH")
  .option("--tamper", "Mutate MEMO_TEXT by 1 char to verify non-blind-signing block", false)
  .action((opts: { qr?: string; amount: string; country: string; tamper?: boolean }) =>
    runCashoutCommand(opts)
  );

program
  .command("agent-check <endpointUrl>")
  .description(
    "Autonomous AI agent loop: inspect Soroban SLA uptime, validate Reflector price, and settle x402"
  )
  .option("-m, --method <method>", "HTTP method", "POST")
  .option("-d, --data <json>", "JSON request body")
  .option("--max-usd <amount>", "Maximum USD spend guard", "0.10")
  .option("--min-uptime-bps <bps>", "Minimum provider reliability in basis points (0-10000)", "0")
  .option("--provider <address>", "Override provider G... address checked on TingiSlaRegistry")
  .action(
    (
      endpointUrl: string,
      opts: {
        method: string;
        data?: string;
        maxUsd: string;
        minUptimeBps: string;
        provider?: string;
      }
    ) => runAgentCheckCommand({ url: endpointUrl, ...opts })
  );

program.parseAsync(process.argv).catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
