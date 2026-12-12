import {
  FacilitatorResponseError,
  type HTTPRequestContext,
  type HTTPResponseInstructions,
  type x402HTTPResourceServer,
} from "@x402/core/server";
import type { PaymentPayload, PaymentRequirements } from "@x402/core/types";
import type {
  ResolvedTingi402Config,
  Tingi402NextHandler,
  Tingi402PaymentContext,
} from "./types.js";
import {
  attachHeadersToResponse,
  buildFacilitatorErrorResponse,
  buildPaymentContext,
  toWebResponse,
} from "./x402-adapter.js";

export type VerifiedX402Context = {
  ok: true;
  paymentPayload: PaymentPayload;
  paymentRequirements: PaymentRequirements;
  declaredExtensions?: Record<string, unknown>;
  settle: (
    responseBody?: Buffer,
    responseHeaders?: Record<string, string>
  ) => Promise<
    | { ok: true; payment: Tingi402PaymentContext; headers: Record<string, string> }
    | { ok: false; response: HTTPResponseInstructions }
  >;
  cancel: (
    reason: "handler_threw" | "handler_failed",
    details?: { error?: unknown; responseStatus?: number }
  ) => Promise<Record<string, string> | undefined>;
};

export type VerifyHttpContextResult =
  { ok: false; response: HTTPResponseInstructions } | VerifiedX402Context;

async function runSettleCall(
  settle: VerifiedX402Context["settle"],
  responseBody?: Buffer,
  responseHeaders?: Record<string, string>
): Promise<
  | { ok: true; payment: Tingi402PaymentContext; headers: Record<string, string> }
  | { ok: false; response: Response }
> {
  try {
    const settled = await settle(responseBody, responseHeaders);
    return settled.ok ? settled : { ok: false, response: toWebResponse(settled.response) };
  } catch (error) {
    if (error instanceof FacilitatorResponseError) {
      return { ok: false, response: buildFacilitatorErrorResponse(error) };
    }
    throw error;
  }
}

export async function handleBeforeHandlerFlow(params: {
  req: Request;
  handler: Tingi402NextHandler;
  verified: VerifiedX402Context;
  routeParams?: Record<string, string | string[]>;
}): Promise<Response> {
  const settled = await runSettleCall(params.verified.settle);
  if (!settled.ok) return settled.response;

  const handlerResponse = await params.handler(params.req, {
    payment: settled.payment,
    routeParams: params.routeParams,
  });
  return attachHeadersToResponse(handlerResponse, settled.headers);
}

export async function handleAfterHandlerFlow(params: {
  config: ResolvedTingi402Config;
  req: Request;
  handler: Tingi402NextHandler;
  verified: VerifiedX402Context;
  routeParams?: Record<string, string | string[]>;
}): Promise<Response> {
  const pendingPayment = buildPaymentContext({
    config: params.config,
    paymentRequirements: params.verified.paymentRequirements,
  });

  let handlerResponse: Response;
  try {
    handlerResponse = await params.handler(params.req, {
      payment: pendingPayment,
      routeParams: params.routeParams,
    });
  } catch (error) {
    await params.verified.cancel("handler_threw", { error });
    throw error;
  }

  if (handlerResponse.status >= 400) {
    const failureHeaders = await params.verified.cancel("handler_failed", {
      responseStatus: handlerResponse.status,
    });
    return failureHeaders
      ? attachHeadersToResponse(handlerResponse, failureHeaders)
      : handlerResponse;
  }

  const responseBuffer = Buffer.from(await handlerResponse.clone().arrayBuffer());
  const responseHeaders = Object.fromEntries(handlerResponse.headers.entries());
  const settled = await runSettleCall(params.verified.settle, responseBuffer, responseHeaders);
  return settled.ok ? attachHeadersToResponse(handlerResponse, settled.headers) : settled.response;
}

type VerifiedProcessResult = Extract<
  Awaited<ReturnType<x402HTTPResourceServer["processHTTPRequest"]>>,
  { type: "payment-verified" }
>;

function createSettlementCallback(params: {
  config: ResolvedTingi402Config;
  httpServer: x402HTTPResourceServer;
  httpContext: HTTPRequestContext;
  processResult: VerifiedProcessResult;
}): VerifiedX402Context["settle"] {
  const { config, httpServer, httpContext, processResult } = params;
  return async (responseBody, responseHeaders) => {
    const settleResult = await httpServer.processSettlement(
      processResult.paymentPayload,
      processResult.paymentRequirements,
      processResult.declaredExtensions,
      { request: httpContext, responseBody, responseHeaders },
      undefined,
      processResult.beforeHandlerSettlement
    );
    if (!settleResult.success) return { ok: false, response: settleResult.response };
    const payment = buildPaymentContext({
      config,
      paymentRequirements: processResult.paymentRequirements,
      settleResponse: settleResult,
    });
    const headers: Record<string, string> = {
      ...settleResult.headers,
      "X-Tingi402-Mode": "x402",
      ...(payment.txHash ? { "X-Tingi402-Tx": payment.txHash } : {}),
    };
    return { ok: true, payment, headers };
  };
}

export function buildVerifiedResult(params: {
  config: ResolvedTingi402Config;
  httpServer: x402HTTPResourceServer;
  httpContext: HTTPRequestContext;
  processResult: VerifiedProcessResult;
}): VerifiedX402Context {
  const { httpServer, processResult } = params;
  return {
    ok: true,
    paymentPayload: processResult.paymentPayload,
    paymentRequirements: processResult.paymentRequirements,
    declaredExtensions: processResult.declaredExtensions,
    settle: createSettlementCallback(params),
    cancel: async (reason, details) => {
      const cancelSettle = await processResult.cancellationDispatcher.cancel({
        reason,
        ...details,
      });
      return httpServer.createFailurePathSettlementHeaders(
        cancelSettle,
        processResult.beforeHandlerSettlement,
        processResult.paymentPayload,
        null
      );
    },
  };
}
