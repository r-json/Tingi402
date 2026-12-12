import {
  FacilitatorResponseError,
  getFacilitatorResponseError,
  withPrivateCacheControl,
  type HTTPRequestContext,
  type HTTPResponseInstructions,
} from "@x402/core/server";
import { ExpressAdapter } from "@x402/express";
import type { NextFunction, Request, RequestHandler, Response } from "express";
import {
  resolveTingi402Config,
  Tingi402ConfigError,
  type Tingi402Config,
  type Tingi402HandlerContext,
  type Tingi402PaymentContext,
} from "./types.js";
import { safeDecodePath } from "./x402-adapter.js";
import { createX402Gate, type CreateX402GateOptions, type X402Gate } from "./x402-gate.js";

export interface Tingi402ExpressRequest extends Request {
  tingi402Payment?: Tingi402PaymentContext;
}

export type Tingi402ExpressHandler = (
  req: Tingi402ExpressRequest,
  res: Response,
  ctx: Tingi402HandlerContext
) => unknown | Promise<unknown>;

function sendExpressInstructions(res: Response, instructions: HTTPResponseInstructions): void {
  res.status(instructions.status);
  for (const [key, value] of Object.entries(instructions.headers)) {
    res.setHeader(key, value);
  }
  const contentType =
    instructions.headers["Content-Type"] ?? instructions.headers["content-type"] ?? "";
  if (
    instructions.isHtml ||
    (typeof instructions.body === "string" && contentType.includes("text/"))
  ) {
    res.send(instructions.body ?? "");
    return;
  }
  res.json(instructions.body ?? {});
}

function buildExpressHttpContext(req: Request): HTTPRequestContext {
  const adapter = new ExpressAdapter(req);
  return {
    adapter,
    path: req.path,
    decodedPath: safeDecodePath(req.path),
    method: req.method,
    paymentHeader: adapter.getHeader("payment-signature") ?? adapter.getHeader("x-payment"),
  };
}

function applySettledExpressHeaders(res: Response, headers: Record<string, string>): void {
  for (const [key, value] of Object.entries(headers)) {
    res.setHeader(key, value);
  }
  const existing = res.getHeader("Cache-Control");
  res.setHeader(
    "Cache-Control",
    withPrivateCacheControl(existing != null ? String(existing) : null)
  );
}

async function runExpressGate(params: {
  gate: X402Gate;
  req: Tingi402ExpressRequest;
  res: Response;
  next: NextFunction;
}): Promise<void> {
  const { gate, req, res, next } = params;
  try {
    const verified = await gate.verifyHttpContext(buildExpressHttpContext(req));
    if (!verified.ok) {
      sendExpressInstructions(res, verified.response);
      return;
    }
    const settled = await verified.settle();
    if (!settled.ok) {
      sendExpressInstructions(res, settled.response);
      return;
    }
    req.tingi402Payment = settled.payment;
    applySettledExpressHeaders(res, settled.headers);
    next();
  } catch (error) {
    const facilitatorError =
      error instanceof FacilitatorResponseError ? error : getFacilitatorResponseError(error);
    if (facilitatorError) {
      res.status(502).json({ error: "facilitator_error", message: facilitatorError.message });
      return;
    }
    next(error);
  }
}

export function tingi402Express(
  config: Tingi402Config,
  options?: CreateX402GateOptions
): RequestHandler {
  const resolved = resolveTingi402Config(config);
  if (resolved.mode === "sla-escrow") {
    throw new Tingi402ConfigError(
      'mode "sla-escrow" uses standard Fetch Request/Response handlers via `withTingi402` or `createSlaEscrowGate` so response bodies can be SHA-256 hashed atomically.'
    );
  }
  const gate = createX402Gate(config, options);

  return (req: Tingi402ExpressRequest, res: Response, next: NextFunction): void => {
    void runExpressGate({ gate, req, res, next });
  };
}

export function withTingi402Express(
  config: Tingi402Config,
  handler: Tingi402ExpressHandler,
  options?: CreateX402GateOptions
): RequestHandler {
  const middleware = tingi402Express(config, options);

  return (req: Tingi402ExpressRequest, res: Response, next: NextFunction): void => {
    void middleware(req, res, (err?: unknown) => {
      if (err) {
        next(err);
        return;
      }
      if (!req.tingi402Payment) return;
      Promise.resolve(
        handler(req, res, {
          payment: req.tingi402Payment,
          routeParams: req.params as Record<string, string | string[]>,
        })
      ).catch(next);
    });
  };
}

export * from "./types.js";
