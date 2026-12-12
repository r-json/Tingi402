import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import type { NextConfig } from "next";

// In local monorepo dev, automatically load the root .env (Vercel injects env vars directly)
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootEnvPath = path.resolve(__dirname, "../../.env");
if (fs.existsSync(rootEnvPath)) {
  dotenv.config({ path: rootEnvPath });
}

const nextConfig: NextConfig = {
  transpilePackages: ["@tingi402/middleware"],
  serverExternalPackages: [
    "@stellar/stellar-sdk",
    "@x402/stellar",
    "@x402/core",
    "@x402/fetch",
    "@x402/express",
    "@gaian-network/sdk",
  ],
};

export default nextConfig;
