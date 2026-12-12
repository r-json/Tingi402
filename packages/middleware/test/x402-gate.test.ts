import { encodePaymentSignatureHeader, type FacilitatorClient } from "@x402/core/http";
import type {
  PaymentPayload,
  PaymentRequirements,
  SettleResponse,
  SupportedResponse,
  VerifyResponse,
} from "@x402/core/types";
import { describe, expect, it, vi } from "vitest";
import {
  decodePaymentRequiredHeader,
  decodePaymentResponseHeader,
  normalizePriceUsd,
  resolveTingi402Config,
  STELLAR_TESTNET_USDC_SAC,
  stellarExpertTxUrl,
  Tingi402ConfigError,
} from "../src/index.js";
import { withTingi402 } from "../src/next.js";

const VALID_PAY_TO = "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5";
const VALID_PAYER = "GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN";
const MOCK_TX_HASH = "a1b2c3d4e5f60718293a4b5c6d7e8f90123456789abcdef0123456789abcdef0";

function createMockFacilitator(overrides?: {
  verifyResult?: VerifyResponse;
  settleResult?: SettleResponse;
}): {
  client: FacilitatorClient;
  verifySpy: ReturnType<typeof vi.fn>;
  settleSpy: ReturnType<typeof vi.fn>;
} {
  const verifySpy = vi.fn(
    async (): Promise<VerifyResponse> =>
      overrides?.verifyResult ?? {
        isValid: true,
        payer: VALID_PAYER,
      }
  );

  const settleSpy = vi.fn(
    async (): Promise<SettleResponse> =>
      overrides?.settleResult ?? {
        success: true,
        payer: VALID_PAYER,
        transaction: MOCK_TX_HASH,
        network: "stellar:testnet",
        amount: "100000",
      }
  );

  const client: FacilitatorClient = {
    getSupported: async (): Promise<SupportedResponse> => ({
      kinds: [
        {
          x402Version: 2,
          scheme: "exact",
          network: "stellar:testnet",
          extra: { areFeesSponsored: true },
        },
      ],
      extensions: [],
      signers: {},
    }),
    verify: verifySpy,
    settle: settleSpy,
  };

  return { client, verifySpy, settleSpy };
}

describe("Tingi402 x402 configuration & helpers", () => {
  it("normalizes USD prices with or without '$' prefix", () => {
    expect(normalizePriceUsd("0.01")).toEqual({
      raw: "0.01",
      x402Price: "$0.01",
    });
    expect(normalizePriceUsd("$0.001")).toEqual({
      raw: "0.001",
      x402Price: "$0.001",
    });
  });

  it("rejects zero, negative, or malformed prices", () => {
    expect(() => normalizePriceUsd("0")).toThrow();
    expect(() => normalizePriceUsd("-0.01")).toThrow();
    expect(() => normalizePriceUsd("abc")).toThrow();
  });

  it("rejects invalid Stellar payTo addresses at configuration time", () => {
    expect(() =>
      resolveTingi402Config({
        mode: "x402",
        priceUsd: "0.01",
        payTo: "0xNotAStellarAddress",
        network: "stellar:testnet",
      })
    ).toThrow(Tingi402ConfigError);
  });

  it("builds clickable Stellar Expert Testnet and Pubnet tx URLs", () => {
    expect(stellarExpertTxUrl(MOCK_TX_HASH, "stellar:testnet")).toBe(
      `https://stellar.expert/explorer/testnet/tx/${MOCK_TX_HASH}`
    );
    expect(stellarExpertTxUrl(MOCK_TX_HASH, "stellar:pubnet")).toBe(
      `https://stellar.expert/explorer/public/tx/${MOCK_TX_HASH}`
    );
  });
});

describe("withTingi402 (Next.js App Router x402 gate)", () => {
  it("returns HTTP 402 + decoded PAYMENT-REQUIRED header on unpaid request, then settles and exposes ctx.payment.txHash", async () => {
    const { client, verifySpy, settleSpy } = createMockFacilitator();

    const POST = withTingi402(
      {
        mode: "x402",
        priceUsd: "0.01",
        payTo: VALID_PAY_TO,
        network: "stellar:testnet",
        description: "Receipt OCR demo endpoint",
      },
      async (_req, ctx) => {
        return Response.json({
          ok: true,
          txHash: ctx.payment.txHash,
          explorerUrl: ctx.payment.explorerUrl,
          payer: ctx.payment.payer,
          feesSponsored: ctx.payment.feesSponsored,
        });
      },
      { facilitatorClient: client }
    );

    // 1. Unpaid request must return HTTP 402 with standard PAYMENT-REQUIRED header
    const unpaidRes = await POST(
      new Request("https://tingi402.local/api/demo/receipt-ocr", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ merchant: "Jollibee" }),
      })
    );

    expect(unpaidRes.status).toBe(402);
    const paymentRequiredHeader = unpaidRes.headers.get("PAYMENT-REQUIRED");
    expect(paymentRequiredHeader).toBeTruthy();

    const decodedRequired = decodePaymentRequiredHeader(paymentRequiredHeader!);
    expect(decodedRequired.x402Version).toBe(2);
    expect(decodedRequired.accepts).toHaveLength(1);

    const accepted: PaymentRequirements = decodedRequired.accepts[0]!;
    expect(accepted.scheme).toBe("exact");
    expect(accepted.network).toBe("stellar:testnet");
    expect(accepted.asset).toBe(STELLAR_TESTNET_USDC_SAC);
    expect(accepted.amount).toBe("100000"); // $0.01 * 10^7
    expect(accepted.payTo).toBe(VALID_PAY_TO);
    expect(accepted.extra.areFeesSponsored).toBe(true);

    // 2. Resubmit with PAYMENT-SIGNATURE header -> verifies, settles, runs handler
    const paymentPayload: PaymentPayload = {
      x402Version: 2,
      resource: decodedRequired.resource,
      accepted,
      payload: {
        transaction: "AAAAAgAAAABmockSignedSorobanAuthEntryTransaction==",
      },
    };
    const paymentSigHeader = encodePaymentSignatureHeader(paymentPayload);

    const paidRes = await POST(
      new Request("https://tingi402.local/api/demo/receipt-ocr", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "PAYMENT-SIGNATURE": paymentSigHeader,
        },
        body: JSON.stringify({ merchant: "Jollibee" }),
      })
    );

    expect(paidRes.status).toBe(200);
    expect(verifySpy).toHaveBeenCalledTimes(1);
    expect(settleSpy).toHaveBeenCalledTimes(1);

    const body = (await paidRes.json()) as {
      ok: boolean;
      txHash: string;
      explorerUrl: string;
      payer: string;
      feesSponsored: boolean;
    };
    expect(body.ok).toBe(true);
    expect(body.txHash).toBe(MOCK_TX_HASH);
    expect(body.explorerUrl).toBe(`https://stellar.expert/explorer/testnet/tx/${MOCK_TX_HASH}`);
    expect(body.payer).toBe(VALID_PAYER);
    expect(body.feesSponsored).toBe(true);

    const paymentResponseHeader = paidRes.headers.get("PAYMENT-RESPONSE");
    expect(paymentResponseHeader).toBeTruthy();
    const decodedReceipt = decodePaymentResponseHeader(paymentResponseHeader!);
    expect(decodedReceipt.success).toBe(true);
    expect(decodedReceipt.transaction).toBe(MOCK_TX_HASH);
    expect(paidRes.headers.get("X-Tingi402-Tx")).toBe(MOCK_TX_HASH);
    expect(paidRes.headers.get("Cache-Control")).toContain("private");
  });

  it("does not settle when settlementTiming is 'after-handler' and the handler returns HTTP 500", async () => {
    const { client, verifySpy, settleSpy } = createMockFacilitator();

    const POST = withTingi402(
      {
        mode: "x402",
        priceUsd: "0.01",
        payTo: VALID_PAY_TO,
        network: "stellar:testnet",
        settlementTiming: "after-handler",
      },
      async () => Response.json({ error: "upstream_crash" }, { status: 500 }),
      { facilitatorClient: client }
    );

    const probe = await POST(
      new Request("https://tingi402.local/api/demo/fail", { method: "POST" })
    );
    const decodedRequired = decodePaymentRequiredHeader(probe.headers.get("PAYMENT-REQUIRED")!);

    const sig = encodePaymentSignatureHeader({
      x402Version: 2,
      resource: decodedRequired.resource,
      accepted: decodedRequired.accepts[0]!,
      payload: { transaction: "AAAAAgAAAABmockTx==" },
    });

    const failedRes = await POST(
      new Request("https://tingi402.local/api/demo/fail", {
        method: "POST",
        headers: { "PAYMENT-SIGNATURE": sig },
      })
    );

    expect(failedRes.status).toBe(500);
    expect(verifySpy).toHaveBeenCalledTimes(1);
    expect(settleSpy).not.toHaveBeenCalled();
  });
});
