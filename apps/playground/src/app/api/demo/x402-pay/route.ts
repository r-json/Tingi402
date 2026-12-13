import { resolvePublicOrigin } from "@/lib/tingi-server";
import { runSandboxX402Payment } from "@/lib/x402-trace-runner";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request): Promise<Response> {
  const body = (await req.json().catch(() => ({}))) as { receiptText?: string };
  return runSandboxX402Payment({
    requestOrigin: resolvePublicOrigin(req),
    receiptText: body.receiptText ?? "",
  });
}
