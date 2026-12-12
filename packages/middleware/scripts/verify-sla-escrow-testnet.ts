import path from "node:path";
import { fileURLToPath } from "node:url";
import { Keypair } from "@stellar/stellar-sdk";
import dotenv from "dotenv";
import {
  buildMilestoneEvidence,
  computeCanonicalSha256,
  createTrustlessWorkClient,
  DEFAULT_TRUSTLESS_WORK_DEV_URL,
  STELLAR_TESTNET_USDC_ISSUER,
  trustlessWorkViewerUrl,
  type TrustlessWorkApiClient,
} from "../src/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../../.env") });
dotenv.config();

interface SlaEnv {
  apiUrl: string;
  apiKey: string;
  payTo: string;
  callerSecret: string;
  callerAddress: string;
  arbiterSecret: string;
  arbiterAddress: string;
  providerSignerSecret: string;
  providerSignerAddress: string;
}

function requireEnvVar(key: string): string {
  const val = process.env[key]?.trim();
  if (!val) {
    console.error(`Missing required environment variable in .env: ${key}`);
    process.exit(1);
  }
  return val;
}

function loadSlaEnv(): SlaEnv {
  const apiKey = requireEnvVar("NEXT_PUBLIC_TRUSTLESS_WORK_API_KEY");
  const payTo = requireEnvVar("TINGI402_PAY_TO");
  const callerSecret = requireEnvVar("DEMO_CLIENT_SECRET");
  const arbiterSecret = requireEnvVar("TRUSTLESS_WORK_ARBITER_SECRET");
  const providerSignerSecret = process.env.TINGI402_PROVIDER_SIGNER_SECRET?.trim() || arbiterSecret;
  return {
    apiUrl:
      process.env.NEXT_PUBLIC_TRUSTLESS_WORK_API_URL?.trim() || DEFAULT_TRUSTLESS_WORK_DEV_URL,
    apiKey,
    payTo,
    callerSecret,
    callerAddress: Keypair.fromSecret(callerSecret).publicKey(),
    arbiterSecret,
    arbiterAddress: Keypair.fromSecret(arbiterSecret).publicKey(),
    providerSignerSecret,
    providerSignerAddress: Keypair.fromSecret(providerSignerSecret).publicKey(),
  };
}

async function deployAndFund(client: TrustlessWorkApiClient, env: SlaEnv, label: string) {
  const deployRes = await client.deploySingleRelease({
    signer: env.callerAddress,
    engagementId: `tingi402-cli-${label}-${Date.now()}`,
    title: `Tingi402 CLI SLA (${label})`,
    description: "Tingi402 Day 3 live Stellar Testnet SLA escrow verification.",
    roles: {
      approver: env.callerAddress,
      serviceProvider: env.providerSignerAddress,
      platformAddress: env.payTo,
      releaseSigner: env.callerAddress,
      disputeResolver: env.arbiterAddress,
      receiver: env.payTo,
    },
    amount: 1,
    platformFee: 0,
    milestones: [{ description: "Deliver JSON + SHA-256 proof within 15s SLA" }],
    trustline: { symbol: "USDC", address: STELLAR_TESTNET_USDC_ISSUER },
  });
  const deployed = await client.signAndSubmit({
    step: "deploy",
    unsignedTransaction: deployRes.unsignedTransaction!,
    signerSecret: env.callerSecret,
  });
  const contractId = deployed.contractId!;
  console.log(`  [deploy]  ${deployed.explorerUrl}`);
  console.log(`  Contract: ${contractId}`);
  console.log(`  Viewer  : ${trustlessWorkViewerUrl(contractId)}`);

  const fundRes = await client.fundEscrow({ contractId, signer: env.callerAddress, amount: 1 });
  const funded = await client.signAndSubmit({
    step: "fund",
    unsignedTransaction: fundRes.unsignedTransaction!,
    signerSecret: env.callerSecret,
  });
  console.log(`  [fund]    ${funded.explorerUrl}`);
  return contractId;
}

async function runHealthyPath(client: TrustlessWorkApiClient, env: SlaEnv, contractId: string) {
  const sha256 = computeCanonicalSha256({ ok: true, batch: "PH-BIR-Q4", totalPhp: 1240.5 });
  const statusRes = await client.changeMilestoneStatus({
    contractId,
    milestoneIndex: "0",
    newStatus: "Completed",
    newEvidence: buildMilestoneEvidence({ outputSha256: sha256, elapsedMs: 180, httpStatus: 200 }),
    serviceProvider: env.providerSignerAddress,
  });
  const statusStep = await client.signAndSubmit({
    step: "change-milestone-status",
    unsignedTransaction: statusRes.unsignedTransaction!,
    signerSecret: env.providerSignerSecret,
  });
  console.log(`  [proof]   ${statusStep.explorerUrl}`);

  const approveRes = await client.approveMilestone({
    contractId,
    milestoneIndex: "0",
    approver: env.callerAddress,
  });
  const approveStep = await client.signAndSubmit({
    step: "approve-milestone",
    unsignedTransaction: approveRes.unsignedTransaction!,
    signerSecret: env.callerSecret,
  });
  console.log(`  [approve] ${approveStep.explorerUrl}`);

  const releaseRes = await client.releaseFunds({ contractId, releaseSigner: env.callerAddress });
  const releaseStep = await client.signAndSubmit({
    step: "release-funds",
    unsignedTransaction: releaseRes.unsignedTransaction!,
    signerSecret: env.callerSecret,
  });
  console.log(`  [release] ${releaseStep.explorerUrl}`);
}

async function runCrashDisputePath(
  client: TrustlessWorkApiClient,
  env: SlaEnv,
  contractId: string
) {
  const disputeRes = await client.startDispute({ contractId, signer: env.callerAddress });
  const disputeStep = await client.signAndSubmit({
    step: "start-dispute",
    unsignedTransaction: disputeRes.unsignedTransaction!,
    signerSecret: env.callerSecret,
  });
  console.log(`  [dispute] ${disputeStep.explorerUrl}`);

  const balances = await client.getEscrowBalances([contractId]).catch(() => []);
  const refundAmount = balances.find((b) => b.address === contractId)?.balance || 1;
  const resolveRes = await client.resolveDispute({
    contractId,
    disputeResolver: env.arbiterAddress,
    distributions: [{ address: env.callerAddress, amount: refundAmount }],
  });
  const resolveStep = await client.signAndSubmit({
    step: "resolve-dispute",
    unsignedTransaction: resolveRes.unsignedTransaction!,
    signerSecret: env.arbiterSecret,
  });
  console.log(`  [refund]  ${resolveStep.explorerUrl}`);
}

async function main(): Promise<void> {
  const env = loadSlaEnv();
  const isCrash = process.argv.includes("--crash");
  const modeLabel = isCrash ? "crash-dispute" : "healthy-release";
  console.log(`\n=== Tingi402 Day 3 Trustless Work SLA Escrow (${modeLabel}) ===\n`);
  const client = createTrustlessWorkClient({
    apiUrl: env.apiUrl,
    apiKey: env.apiKey,
    network: "stellar:testnet",
  });
  const contractId = await deployAndFund(client, env, modeLabel);
  if (isCrash) {
    await runCrashDisputePath(client, env, contractId);
  } else {
    await runHealthyPath(client, env, contractId);
  }
  console.log("\n=== LIVE TRUSTLESS WORK SLA ESCROW VERIFIED ===\n");
}

main().catch((err) => {
  console.error("\n[Tingi402 Day 3 SLA Verification Failed]");
  console.error(err instanceof Error ? (err.stack ?? err.message) : String(err));
  process.exit(1);
});
