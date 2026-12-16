import { getGaianServerClient } from "@/lib/gaian-server";

export const dynamic = "force-dynamic";

export async function POST(req: Request): Promise<Response> {
  const loaded = getGaianServerClient();
  if (!loaded.ok) return loaded.response;

  const body = (await req.json().catch(() => ({}))) as { qrString?: string; country?: string };
  const qrString = typeof body.qrString === "string" ? body.qrString.trim() : "";
  const country =
    typeof body.country === "string" && body.country.trim() ? body.country.trim() : "PH";

  if (!qrString) {
    return Response.json(
      {
        ok: false,
        error: "missing_qr_string",
        message: "Provide an EMVCo QR string (PH QRPh, BR PIX, CO, AR, or TH PromptPay).",
      },
      { status: 400 }
    );
  }

  try {
    const parsed = await loaded.client.parseQr({ qrString, country });
    return Response.json({
      ok: true,
      environment: loaded.client.environment,
      requestId: parsed.requestId,
      qrInfo: parsed.qrInfo,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return Response.json({ ok: false, error: "gaian_parse_qr_failed", message }, { status: 400 });
  }
}
