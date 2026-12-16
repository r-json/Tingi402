import type { SupportedResponse } from "@x402/core/types";
import type { RequestHandler } from "express";
import { tingi402Express, withTingi402Express, type Tingi402ExpressHandler } from "./express.js";
import { withTingi402, type NextAppRouteHandler, type WithTingi402Options } from "./next.js";
import { createSlaEscrowGate, type SlaEscrowGate } from "./sla-escrow-gate.js";
import {
  resolveTingi402Config,
  type ResolvedTingi402Config,
  type Tingi402Config,
  type Tingi402NextHandler,
} from "./types.js";
import {
  createTingi402FetchClient,
  createX402FacilitatorClient,
  createX402Gate,
  decodePaymentRequiredHeader,
  decodePaymentResponseHeader,
  decodePaymentSignatureHeader,
  FetchRequestAdapter,
  type CreateX402GateOptions,
  type X402Gate,
} from "./x402-gate.js";

export interface Tingi402Instance {
  readonly config: ResolvedTingi402Config;
  readonly gate: X402Gate | SlaEscrowGate;
  next(handler: Tingi402NextHandler): NextAppRouteHandler;
  express(): RequestHandler;
  expressHandler(handler: Tingi402ExpressHandler): RequestHandler;
  inspectFacilitator(): Promise<SupportedResponse | null>;
}

function isX402Gate(gate: X402Gate | SlaEscrowGate): gate is X402Gate {
  return "facilitatorClient" in gate && "inspectFacilitator" in gate;
}

/**
 * Main Tingi402 factory supporting both Next.js App Router and Express
 * across `mode: "x402"` and `mode: "sla-escrow"`.
 */
export function tingi402(config: Tingi402Config, options?: WithTingi402Options): Tingi402Instance {
  const resolved = resolveTingi402Config(config);
  const gate: X402Gate | SlaEscrowGate =
    resolved.mode === "sla-escrow"
      ? createSlaEscrowGate(config, options)
      : createX402Gate(config, options);

  const expressOpts: CreateX402GateOptions | undefined = isX402Gate(gate)
    ? { ...options, facilitatorClient: gate.facilitatorClient }
    : options;

  return {
    config: resolved,
    gate,
    next: (handler: Tingi402NextHandler): NextAppRouteHandler => {
      return async (req, context) => {
        const routeParams = context?.params ? await context.params : undefined;
        return gate.handleRequest(req, handler, routeParams);
      };
    },
    express: () => tingi402Express(config, expressOpts),
    expressHandler: (handler: Tingi402ExpressHandler) =>
      withTingi402Express(config, handler, expressOpts),
    inspectFacilitator: async () => (isX402Gate(gate) ? gate.inspectFacilitator() : null),
  };
}

export * from "./types.js";
export * from "./retry-utils.js";
export * from "./reflector.js";
export * from "./receipt-parser.js";
export * from "./sla-proof.js";
export * from "./sla-registry.js";
export * from "./trustless-work-client.js";
export * from "./sla-escrow-gate.js";
export * from "./gaian-verifier.js";
export * from "./gaian-client.js";
export {
  createTingi402FetchClient,
  createX402FacilitatorClient,
  createX402Gate,
  decodePaymentRequiredHeader,
  decodePaymentResponseHeader,
  decodePaymentSignatureHeader,
  FetchRequestAdapter,
  tingi402Express,
  withTingi402,
  withTingi402Express,
  type CreateX402GateOptions,
  type NextAppRouteHandler,
  type Tingi402ExpressHandler,
  type WithTingi402Options,
  type X402Gate,
};
