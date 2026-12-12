import { runSandboxX402Payment } from "@/lib/x402-trace-runner";

export const dynamic = "force-dynamic";

export async function POST(req: Request): Promise<Response> {
  const body = (await req.json().catch(() => ({}))) as { receiptText?: string };
  return runSandboxX402Payment({
    requestOrigin: new URL(req.url).origin,
    receiptText: body.receiptText ?? "",
  });
}
