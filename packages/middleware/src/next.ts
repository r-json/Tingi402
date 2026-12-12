import { createSlaEscrowGate, type CreateSlaEscrowGateOptions } from "./sla-escrow-gate.js";
import { resolveTingi402Config, type Tingi402Config, type Tingi402NextHandler } from "./types.js";
import { createX402Gate, type CreateX402GateOptions } from "./x402-gate.js";

export type NextRouteContext = {
  params?: Record<string, string | string[]> | Promise<Record<string, string | string[]>>;
};

export type NextAppRouteHandler = (req: Request, context?: NextRouteContext) => Promise<Response>;

export type WithTingi402Options = CreateX402GateOptions & CreateSlaEscrowGateOptions;

/**
 * 5-line Next.js App Router wrapper for Tingi402 supporting both
 * `mode: "x402"` (instant Stellar micropayments) and `mode: "sla-escrow"`
 * (Trustless Work Soroban SLA Escrow with SHA-256 response proof).
 */
export function withTingi402(
  config: Tingi402Config,
  handler: Tingi402NextHandler,
  options?: WithTingi402Options
): NextAppRouteHandler {
  const resolved = resolveTingi402Config(config);
  const gate =
    resolved.mode === "sla-escrow"
      ? createSlaEscrowGate(config, options)
      : createX402Gate(config, options);

  return async (req: Request, context?: NextRouteContext): Promise<Response> => {
    const routeParams = context?.params ? await context.params : undefined;
    return gate.handleRequest(req, handler, routeParams);
  };
}

export * from "./types.js";
export * from "./reflector.js";
export * from "./sla-proof.js";
export * from "./trustless-work-client.js";
export * from "./sla-escrow-gate.js";
export * from "./gaian-verifier.js";
export * from "./gaian-client.js";
export {
  createTingi402FetchClient,
  createX402Gate,
  decodePaymentRequiredHeader,
  decodePaymentResponseHeader,
  decodePaymentSignatureHeader,
} from "./x402-gate.js";
