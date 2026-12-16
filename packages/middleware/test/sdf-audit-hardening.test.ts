import {
  Account,
  Asset,
  BASE_FEE,
  Keypair,
  Memo,
  MuxedAccount,
  Operation,
  TransactionBuilder,
  xdr,
} from "@stellar/stellar-sdk";
import { describe, expect, it, vi } from "vitest";
import {
  buildReplayGaianStellarXdr,
  evaluateReflectorFreshness,
  resolveRegistryRuntime,
  resolveTingi402Config,
  sendTransactionWithRetry,
  STELLAR_NETWORK_PASSPHRASES,
  STELLAR_TESTNET_USDC_ISSUER,
  Tingi402ConfigError,
  verifyGaianStellarTx,
  type ExpectedGaianOrder,
} from "../src/index.js";

const PAYER = Keypair.random().publicKey();
const DEPOSIT = Keypair.random().publicKey();
const PASSPHRASE = STELLAR_NETWORK_PASSPHRASES["stellar:testnet"];
const NOW_SEC = 1_800_000_000;

const BASE_ORDER: ExpectedGaianOrder = {
  expectedPayer: PAYER,
  expectedDepositAddress: DEPOSIT,
  expectedAssetCode: "USDC",
  expectedAssetIssuer: STELLAR_TESTNET_USDC_ISSUER,
  expectedAmount: "5.00",
  expectedMemoText: "GAIAN-PH-948271",
  network: "stellar:testnet",
  nowEpochSec: NOW_SEC,
  maxOrderExpiresAtSec: NOW_SEC + 300,
};

describe("SDF Audit Hardening — Gaian XDR Spoofing Edge Cases", () => {
  it("blocks excessive transaction fee burn drain (> maxFeeStroops)", () => {
    const feeDrainXdr = buildReplayGaianStellarXdr({
      payer: PAYER,
      depositAddress: DEPOSIT,
      assetCode: "USDC",
      assetIssuer: STELLAR_TESTNET_USDC_ISSUER,
      amount: "5.0000000",
      memoText: "GAIAN-PH-948271",
      fee: "50000000", // 5.0 XLM fee burn
      minTimeSec: NOW_SEC - 10,
      maxTimeSec: NOW_SEC + 180,
    });
    const res = verifyGaianStellarTx(feeDrainXdr, BASE_ORDER);
    expect(res.ok).toBe(false);
    expect(res.failures).toContain("amountExact");
    expect(res.checks.amountExact.detail).toContain("blocks fee burn");
  });

  it("blocks pathPaymentStrictReceive same-asset and unbounded cross-asset sendMax drains", () => {
    const usdc = new Asset("USDC", STELLAR_TESTNET_USDC_ISSUER);
    const sameAssetDrain = new TransactionBuilder(new Account(PAYER, "1"), {
      fee: BASE_FEE,
      networkPassphrase: PASSPHRASE,
      timebounds: { minTime: NOW_SEC - 5, maxTime: NOW_SEC + 120 },
    })
      .addOperation(
        Operation.pathPaymentStrictReceive({
          sendAsset: usdc,
          sendMax: "5000.0000000",
          destination: DEPOSIT,
          destAsset: usdc,
          destAmount: "5.0000000",
        })
      )
      .addMemo(Memo.text("GAIAN-PH-948271"))
      .build();

    const sameRes = verifyGaianStellarTx(sameAssetDrain.toXDR(), BASE_ORDER);
    expect(sameRes.ok).toBe(false);
    expect(sameRes.failures).toContain("amountExact");

    const crossAssetUnbounded = buildReplayGaianStellarXdr({
      payer: PAYER,
      depositAddress: DEPOSIT,
      assetCode: "USDC",
      amount: "5.0000000",
      memoText: "GAIAN-PH-948271",
      operationMode: "pathPaymentStrictReceive",
      pathSendMax: "9999.0000000",
      minTimeSec: NOW_SEC - 5,
      maxTimeSec: NOW_SEC + 120,
    });
    const crossRes = verifyGaianStellarTx(crossAssetUnbounded, BASE_ORDER);
    expect(crossRes.ok).toBe(false);
    expect(crossRes.failures).toContain("amountExact");
  });

  it("blocks muxed destination spoofing and Soroban invokeHostFunction injection", () => {
    const muxedDest = new MuxedAccount(new Account(DEPOSIT, "0"), "42").accountId();
    const muxedTx = new TransactionBuilder(new Account(PAYER, "1"), {
      fee: BASE_FEE,
      networkPassphrase: PASSPHRASE,
      timebounds: { minTime: NOW_SEC - 5, maxTime: NOW_SEC + 120 },
    })
      .addOperation(
        Operation.payment({
          destination: muxedDest,
          asset: new Asset("USDC", STELLAR_TESTNET_USDC_ISSUER),
          amount: "5.0000000",
        })
      )
      .addMemo(Memo.text("GAIAN-PH-948271"))
      .build();

    const muxRes = verifyGaianStellarTx(muxedTx.toXDR(), BASE_ORDER);
    expect(muxRes.ok).toBe(false);
    expect(muxRes.failures).toContain("depositAddressMatch");

    const sorobanTx = new TransactionBuilder(new Account(PAYER, "1"), {
      fee: BASE_FEE,
      networkPassphrase: PASSPHRASE,
      timebounds: { minTime: NOW_SEC - 5, maxTime: NOW_SEC + 120 },
    })
      .addOperation(
        Operation.invokeHostFunction({
          func: xdr.HostFunction.hostFunctionTypeUploadContractWasm(Buffer.from([0x00])),
          auth: [],
        })
      )
      .build();

    const sorobanRes = verifyGaianStellarTx(sorobanTx.toXDR(), BASE_ORDER);
    expect(sorobanRes.ok).toBe(false);
    expect(sorobanRes.failures).toContain("depositAddressMatch");
    expect(sorobanRes.failures).toContain("assetMatch");
    expect(sorobanRes.failures).toContain("memoTextMatch");
  });
});

describe("SDF Audit Hardening — Stellar RPC Retry, Reflector Freshness & x402 Credential Hygiene", () => {
  it("retries TRY_AGAIN_LATER on Stellar RPC sendTransaction and throws on exhaustion or ERROR", async () => {
    const retrySend = vi
      .fn()
      .mockResolvedValueOnce({ status: "TRY_AGAIN_LATER", hash: "abc" })
      .mockResolvedValueOnce({ status: "PENDING", hash: "abc" });
    const ok = await sendTransactionWithRetry({ send: retrySend, maxAttempts: 3, delayMs: 0 });
    expect(ok.status).toBe("PENDING");
    expect(retrySend).toHaveBeenCalledTimes(2);

    const exhausted = vi.fn().mockResolvedValue({ status: "TRY_AGAIN_LATER", hash: "abc" });
    await expect(
      sendTransactionWithRetry({ send: exhausted, maxAttempts: 2, delayMs: 0 })
    ).rejects.toThrow("TRY_AGAIN_LATER");

    const errored = vi.fn().mockResolvedValue({
      status: "ERROR",
      hash: "abc",
      errorResult: { code: "txBadSeq" },
    });
    await expect(
      sendTransactionWithRetry({ send: errored, maxAttempts: 2, delayMs: 0 })
    ).rejects.toThrow("sendTransaction rejected");
  });

  it("refuses silent Testnet RPC fallback when stellar:pubnet has no mainnet RPC URL", () => {
    const prevMain = process.env.STELLAR_MAINNET_RPC_URL;
    const prevRpc = process.env.STELLAR_RPC_URL;
    delete process.env.STELLAR_MAINNET_RPC_URL;
    delete process.env.STELLAR_RPC_URL;
    try {
      expect(() => resolveRegistryRuntime({ network: "stellar:pubnet" })).toThrow(
        "Mainnet Stellar RPC URL required"
      );
    } finally {
      if (prevMain !== undefined) process.env.STELLAR_MAINNET_RPC_URL = prevMain;
      if (prevRpc !== undefined) process.env.STELLAR_RPC_URL = prevRpc;
    }
  });

  it("enforces Reflector SEP-40 2x resolution() staleness flag and hard maxStalenessSeconds cap", () => {
    const fresh = evaluateReflectorFreshness({
      timestampSeconds: NOW_SEC - 120,
      resolutionSeconds: 300,
      nowEpochSec: NOW_SEC,
    });
    expect(fresh).toEqual({ ageSeconds: 120, isStale: false });

    const stale = evaluateReflectorFreshness({
      timestampSeconds: NOW_SEC - 900,
      resolutionSeconds: 300,
      nowEpochSec: NOW_SEC,
    });
    expect(stale).toEqual({ ageSeconds: 900, isStale: true });

    expect(() =>
      evaluateReflectorFreshness({
        timestampSeconds: NOW_SEC - 900,
        resolutionSeconds: 300,
        nowEpochSec: NOW_SEC,
        maxStalenessSeconds: 600,
      })
    ).toThrow("Reflector SEP-40 price is stale");
  });

  it("rejects pasted S... secret keys as payTo and never leaks OZ Bearer key to unrelated facilitators", () => {
    const secretKey = Keypair.random().secret();
    expect(() =>
      resolveTingi402Config({
        mode: "x402",
        priceUsd: "0.01",
        payTo: secretKey,
        network: "stellar:testnet",
      })
    ).toThrow(Tingi402ConfigError);

    const prevKey = process.env.X402_FACILITATOR_API_KEY;
    const prevUrl = process.env.X402_FACILITATOR_URL;
    process.env.X402_FACILITATOR_API_KEY = "oz-secret-token";
    process.env.X402_FACILITATOR_URL = "https://channels.openzeppelin.com/x402/testnet";
    try {
      const thirdParty = resolveTingi402Config({
        mode: "x402",
        priceUsd: "0.01",
        payTo: DEPOSIT,
        network: "stellar:testnet",
        facilitatorUrl: "https://x402.org/facilitator",
      });
      expect(thirdParty.facilitatorApiKey).toBeUndefined();

      const ozDefault = resolveTingi402Config({
        mode: "x402",
        priceUsd: "0.01",
        payTo: DEPOSIT,
        network: "stellar:testnet",
      });
      expect(ozDefault.facilitatorApiKey).toBe("oz-secret-token");
    } finally {
      if (prevKey !== undefined) process.env.X402_FACILITATOR_API_KEY = prevKey;
      else delete process.env.X402_FACILITATOR_API_KEY;
      if (prevUrl !== undefined) process.env.X402_FACILITATOR_URL = prevUrl;
      else delete process.env.X402_FACILITATOR_URL;
    }
  });
});
