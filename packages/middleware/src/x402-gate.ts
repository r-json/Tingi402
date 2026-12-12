import {
  getFacilitatorResponseError,
  HTTPFacilitatorClient,
  prepareHttpServer,
  x402HTTPResourceServer,
  x402ResourceServer,
  type FacilitatorClient,
  type HTTPRequestContext,
  type RouteConfig,
} from "@x402/core/server";
import type { SupportedResponse } from "@x402/core/types";
import { convertToTokenAmount } from "@x402/stellar";
import { ExactStellarScheme as ExactStellarServerScheme } from "@x402/stellar/exact/server";
import {
  resolveTingi402Config,
  STELLAR_USDC_DECIMALS,
  type ResolvedTingi402Config,
  type Tingi402Config,
  type Tingi402NextHandler,
} from "./types.js";
import {
  buildFacilitatorErrorResponse,
  FetchRequestAdapter,
  safeDecodePath,
  toWebResponse,
} from "./x402-adapter.js";
import {
  createTingi402FetchClient,
  decodePaymentRequiredHeader,
  decodePaymentResponseHeader,
  decodePaymentSignatureHeader,
  type CreateTingi402FetchClientOptions,
} from "./x402-client.js";
import {
  buildVerifiedResult,
  handleAfterHandlerFlow,
  handleBeforeHandlerFlow,
  type VerifiedX402Context,
  type VerifyHttpContextResult,
} from "./x402-flows.js";

export interface CreateX402GateOptions {
  facilitatorClient?: FacilitatorClient;
  forceJson402?: boolean;
}

export interface X402Gate {
  readonly config: ResolvedTingi402Config;
  readonly httpServer: x402HTTPResourceServer;
  readonly resourceServer: x402ResourceServer;
  readonly facilitatorClient: FacilitatorClient;
  ensureInitialized(): Promise<void>;
  inspectFacilitator(): Promise<SupportedResponse>;
  handleRequest(
    req: Request,
    handler: Tingi402NextHandler,
    routeParams?: Record<string, string | string[]>
  ): Promise<Response>;
  verifyHttpContext(context: HTTPRequestContext): Promise<VerifyHttpContextResult>;
}

export function createX402FacilitatorClient(
  config: Pick<
    ResolvedTingi402Config,
    "resolvedFacilitatorUrl" | "facilitatorApiKey" | "facilitatorTimeoutMs"
  >
): HTTPFacilitatorClient {
  const apiKey = config.facilitatorApiKey;
  return new HTTPFacilitatorClient({
    url: config.resolvedFacilitatorUrl,
    timeoutMs: config.facilitatorTimeoutMs,
    ...(apiKey
      ? {
          createAuthHeaders: async () => {
            const headers = { Authorization: `Bearer ${apiKey}` };
            return { verify: headers, settle: headers, supported: headers };
          },
        }
      : {}),
  });
}

function buildUnpaidResponse(config: ResolvedTingi402Config) {
  return async () => ({
    contentType: "application/json",
    body: {
      error: "payment_required",
      protocol: "x402",
      provider: "tingi402",
      mode: "x402",
      network: config.network,
      priceUsd: config.normalizedPriceUsd,
      asset: config.resolvedAsset,
      payTo: config.payTo,
      facilitator: config.resolvedFacilitatorUrl,
      hint: "Sign a Stellar Soroban authorization entry per the PAYMENT-REQUIRED header and retry with PAYMENT-SIGNATURE.",
    },
  });
}

function buildX402RouteConfig(config: ResolvedTingi402Config): RouteConfig {
  const price = config.asset
    ? {
        asset: config.asset,
        amount: convertToTokenAmount(config.normalizedPriceUsd, STELLAR_USDC_DECIMALS),
      }
    : config.x402Price;

  return {
    accepts: {
      scheme: "exact",
      price,
      network: config.network,
      payTo: config.payTo,
      maxTimeoutSeconds: config.maxTimeoutSeconds,
    },
    description: config.description,
    mimeType: config.mimeType,
    unpaidResponseBody: buildUnpaidResponse(config),
    settlementFailedResponseBody: async (_ctx, failure) => ({
      contentType: "application/json",
      body: {
        error: "settlement_failed",
        reason: failure.errorReason,
        message: failure.errorMessage ?? failure.errorReason,
        network: failure.network,
        payer: failure.payer,
      },
    }),
  };
}

function buildFetchHttpContext(req: Request, forceJson402: boolean): HTTPRequestContext {
  const adapter = new FetchRequestAdapter(req, { forceJson402 });
  const path = adapter.getPath();
  return {
    adapter,
    path,
    decodedPath: safeDecodePath(path),
    method: adapter.getMethod(),
    paymentHeader: adapter.getHeader("payment-signature") ?? adapter.getHeader("x-payment"),
  };
}

async function runGateRequest(params: {
  config: ResolvedTingi402Config;
  forceJson402: boolean;
  verifyHttpContext: (ctx: HTTPRequestContext) => Promise<VerifyHttpContextResult>;
  req: Request;
  handler: Tingi402NextHandler;
  routeParams?: Record<string, string | string[]>;
}): Promise<Response> {
  let verified: VerifyHttpContextResult;
  try {
    verified = await params.verifyHttpContext(
      buildFetchHttpContext(params.req, params.forceJson402)
    );
  } catch (error) {
    const facilitatorError = getFacilitatorResponseError(error);
    if (facilitatorError) return buildFacilitatorErrorResponse(facilitatorError);
    throw error;
  }
  if (!verified.ok) return toWebResponse(verified.response);

  return params.config.settlementTiming === "before-handler"
    ? handleBeforeHandlerFlow({
        req: params.req,
        handler: params.handler,
        verified,
        routeParams: params.routeParams,
      })
    : handleAfterHandlerFlow({
        config: params.config,
        req: params.req,
        handler: params.handler,
        verified,
        routeParams: params.routeParams,
      });
}

export function createX402Gate(
  inputConfig: Tingi402Config,
  options?: CreateX402GateOptions
): X402Gate {
  const config = resolveTingi402Config(inputConfig);
  const facilitatorClient = options?.facilitatorClient ?? createX402FacilitatorClient(config);
  const resourceServer = new x402ResourceServer(facilitatorClient).register(
    config.network,
    new ExactStellarServerScheme()
  );
  const httpServer = new x402HTTPResourceServer(resourceServer, buildX402RouteConfig(config));
  const { init } = prepareHttpServer(httpServer, undefined, true);
  const forceJson402 = options?.forceJson402 ?? true;

  async function verifyHttpContext(
    httpContext: HTTPRequestContext
  ): Promise<VerifyHttpContextResult> {
    await init();
    const processResult = await httpServer.processHTTPRequest(httpContext);
    if (processResult.type === "payment-error")
      return { ok: false, response: processResult.response };
    if (processResult.type === "no-payment-required") {
      throw new Error("Tingi402 x402 gate route did not match incoming request context");
    }
    return buildVerifiedResult({ config, httpServer, httpContext, processResult });
  }

  return {
    config,
    httpServer,
    resourceServer,
    facilitatorClient,
    ensureInitialized: () => init(),
    inspectFacilitator: () => facilitatorClient.getSupported(),
    verifyHttpContext,
    handleRequest: (req, handler, routeParams) =>
      runGateRequest({ config, forceJson402, verifyHttpContext, req, handler, routeParams }),
  };
}

export {
  createTingi402FetchClient,
  decodePaymentRequiredHeader,
  decodePaymentResponseHeader,
  decodePaymentSignatureHeader,
  FetchRequestAdapter,
  type CreateTingi402FetchClientOptions,
  type VerifiedX402Context,
  type VerifyHttpContextResult,
};
