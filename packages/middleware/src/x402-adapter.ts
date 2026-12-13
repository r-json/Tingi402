import {
  withPrivateCacheControl,
  type FacilitatorResponseError,
  type HTTPAdapter,
  type HTTPResponseInstructions,
} from "@x402/core/server";
import type { PaymentRequirements, SettleResponse } from "@x402/core/types";
import {
  stellarExpertTxUrl,
  type ResolvedTingi402Config,
  type Tingi402PaymentContext,
} from "./types.js";

export class FetchRequestAdapter implements HTTPAdapter {
  private readonly req: Request;
  private readonly url: URL;
  private readonly forceJson402: boolean;

  constructor(req: Request, options?: { forceJson402?: boolean }) {
    this.req = req;
    this.url = new URL(req.url);
    this.forceJson402 = options?.forceJson402 ?? true;
  }

  getHeader(name: string): string | undefined {
    return this.req.headers.get(name) ?? undefined;
  }

  getMethod(): string {
    return this.req.method;
  }

  getPath(): string {
    return this.url.pathname;
  }

  getUrl(): string {
    const forwardedHost = this.req.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
    const host = forwardedHost || this.req.headers.get("host")?.trim();
    if (!host) return this.req.url;
    const proto =
      this.req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() ||
      this.url.protocol.replace(":", "");
    return `${proto}://${host}${this.url.pathname}${this.url.search}`;
  }

  getAcceptHeader(): string {
    if (this.forceJson402) {
      return "application/json";
    }
    return this.req.headers.get("accept") ?? "application/json";
  }

  getUserAgent(): string {
    return this.req.headers.get("user-agent") ?? "";
  }

  getQueryParams(): Record<string, string | string[]> {
    const params: Record<string, string | string[]> = {};
    for (const [key, value] of this.url.searchParams.entries()) {
      const existing = params[key];
      if (existing === undefined) {
        params[key] = value;
      } else if (Array.isArray(existing)) {
        existing.push(value);
      } else {
        params[key] = [existing, value];
      }
    }
    return params;
  }

  getQueryParam(name: string): string | string[] | undefined {
    const values = this.url.searchParams.getAll(name);
    if (values.length === 0) return undefined;
    if (values.length === 1) return values[0];
    return values;
  }
}

export function safeDecodePath(pathname: string): string {
  try {
    return decodeURIComponent(pathname);
  } catch {
    return pathname;
  }
}

export function toWebResponse(instructions: HTTPResponseInstructions): Response {
  const headers = new Headers(Object.entries(instructions.headers));
  if (instructions.body === undefined || instructions.body === null) {
    return new Response(null, { status: instructions.status, headers });
  }

  const contentType = headers.get("content-type") ?? "";
  const isText =
    instructions.isHtml || (typeof instructions.body === "string" && contentType.includes("text/"));
  if (isText) {
    return new Response(String(instructions.body), { status: instructions.status, headers });
  }

  if (!headers.has("content-type")) {
    headers.set("content-type", "application/json; charset=utf-8");
  }
  return new Response(JSON.stringify(instructions.body), { status: instructions.status, headers });
}

export function attachHeadersToResponse(
  original: Response,
  extraHeaders: Record<string, string>
): Response {
  const merged = new Headers(original.headers);
  for (const [key, value] of Object.entries(extraHeaders)) {
    merged.set(key, value);
  }
  merged.set("Cache-Control", withPrivateCacheControl(merged.get("Cache-Control")));

  return new Response(original.body, {
    status: original.status,
    statusText: original.statusText,
    headers: merged,
  });
}

export function buildFacilitatorErrorResponse(error: FacilitatorResponseError): Response {
  return Response.json({ error: "facilitator_error", message: error.message }, { status: 502 });
}

export interface BuildPaymentContextParams {
  config: ResolvedTingi402Config;
  paymentRequirements: PaymentRequirements;
  settleResponse?: SettleResponse;
  payer?: string;
}

export function buildPaymentContext(params: BuildPaymentContextParams): Tingi402PaymentContext {
  const { config, paymentRequirements, settleResponse } = params;
  const txHash = settleResponse?.transaction || null;
  const payer = settleResponse?.payer || params.payer || "";
  const amountAtomic = settleResponse?.amount || paymentRequirements.amount;
  const extra = paymentRequirements.extra as { areFeesSponsored?: boolean } | undefined;

  return {
    mode: "x402",
    network: config.network,
    txHash,
    explorerUrl: txHash ? stellarExpertTxUrl(txHash, config.network) : null,
    payer,
    payTo: paymentRequirements.payTo,
    priceUsd: config.normalizedPriceUsd,
    asset: paymentRequirements.asset,
    amountAtomic,
    feesSponsored: Boolean(extra?.areFeesSponsored),
    settleResponse,
  };
}
