import {
  Account,
  Asset,
  BASE_FEE,
  Keypair,
  Memo,
  Operation,
  TransactionBuilder,
} from "@stellar/stellar-sdk";
import { describe, expect, it } from "vitest";
import {
  buildReplayGaianStellarXdr,
  parseAmountToStroops,
  tamperGaianXdrMemo,
  verifyGaianStellarTx,
  type ExpectedGaianOrder,
} from "../src/gaian-verifier.js";
import { STELLAR_NETWORK_PASSPHRASES, STELLAR_TESTNET_USDC_ISSUER } from "../src/types.js";

const PAYER = Keypair.random().publicKey();
const DEPOSIT = Keypair.random().publicKey();
const ATTACKER = Keypair.random().publicKey();
const FAKE_ISSUER = Keypair.random().publicKey();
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

function makeValidXdr(
  overrides: Partial<Parameters<typeof buildReplayGaianStellarXdr>[0]> = {}
): string {
  return buildReplayGaianStellarXdr({
    payer: PAYER,
    depositAddress: DEPOSIT,
    assetCode: "USDC",
    assetIssuer: STELLAR_TESTNET_USDC_ISSUER,
    amount: "5.0000000",
    memoText: "GAIAN-PH-948271",
    network: "stellar:testnet",
    minTimeSec: NOW_SEC - 10,
    maxTimeSec: NOW_SEC + 180,
    ...overrides,
  });
}

describe("Gaian Non-Blind-Signing Stellar XDR Verifier — Happy Paths (TC-16)", () => {
  it("1. passes all 6 checks on a valid USDC payment XDR", () => {
    const res = verifyGaianStellarTx(makeValidXdr(), BASE_ORDER);
    expect(res.ok).toBe(true);
    expect(res.failures).toEqual([]);
    expect(res.txHash).toMatch(/^[a-f0-9]{64}$/);
    expect(res.operationCount).toBe(1);
    expect(res.operationType).toBe("payment");
  });

  it("2. accepts equivalent 7-decimal string formatting (5.00 === 5.0000000)", () => {
    expect(parseAmountToStroops("5.00")).toBe(50_000_000n);
    expect(parseAmountToStroops("5.0000000")).toBe(50_000_000n);
    expect(verifyGaianStellarTx(makeValidXdr({ amount: "5" }), BASE_ORDER).ok).toBe(true);
  });

  it("3. passes pathPaymentStrictSend with exact USDC sendAsset and sendAmount", () => {
    const xdr = makeValidXdr({ operationMode: "pathPaymentStrictSend" });
    const res = verifyGaianStellarTx(xdr, BASE_ORDER);
    expect(res.ok).toBe(true);
    expect(res.operationType).toBe("pathPaymentStrictSend");
  });

  it("4. passes pathPaymentStrictReceive with bounded maxPathSendAmount and exact destAmount", () => {
    const xdr = makeValidXdr({ operationMode: "pathPaymentStrictReceive", pathSendMax: "500" });
    const res = verifyGaianStellarTx(xdr, { ...BASE_ORDER, maxPathSendAmount: "600" });
    expect(res.ok).toBe(true);
    expect(res.operationType).toBe("pathPaymentStrictReceive");
  });

  it("5. passes native XLM payment when expectedAssetCode is XLM", () => {
    const xdr = makeValidXdr({ assetCode: "XLM" });
    const res = verifyGaianStellarTx(xdr, { ...BASE_ORDER, expectedAssetCode: "XLM" });
    expect(res.ok).toBe(true);
  });
});

describe("Gaian Non-Blind-Signing Stellar XDR Verifier — Adversarial Vectors (TC-16, TC-17, NFR-03)", () => {
  it("6. rejects tampered MEMO_TEXT mutated by 1 character via tamperGaianXdrMemo", () => {
    const valid = makeValidXdr();
    const { tamperedXdr, originalMemo, tamperedMemo } = tamperGaianXdrMemo(valid);
    expect(tamperedMemo).not.toBe(originalMemo);
    const res = verifyGaianStellarTx(tamperedXdr, BASE_ORDER);
    expect(res.ok).toBe(false);
    expect(res.failures).toContain("memoTextMatch");
  });

  it("7. rejects missing memo (Memo.none())", () => {
    const tx = new TransactionBuilder(new Account(PAYER, "1"), {
      fee: BASE_FEE,
      networkPassphrase: PASSPHRASE,
      timebounds: { minTime: NOW_SEC - 5, maxTime: NOW_SEC + 120 },
    })
      .addOperation(
        Operation.payment({
          destination: DEPOSIT,
          asset: new Asset("USDC", STELLAR_TESTNET_USDC_ISSUER),
          amount: "5.0000000",
        })
      )
      .build();
    const res = verifyGaianStellarTx(tx.toXDR(), BASE_ORDER);
    expect(res.ok).toBe(false);
    expect(res.failures).toContain("memoTextMatch");
  });

  it("8. rejects wrong memo type (Memo.id instead of Memo.text)", () => {
    const tx = new TransactionBuilder(new Account(PAYER, "1"), {
      fee: BASE_FEE,
      networkPassphrase: PASSPHRASE,
      timebounds: { minTime: NOW_SEC - 5, maxTime: NOW_SEC + 120 },
    })
      .addOperation(
        Operation.payment({
          destination: DEPOSIT,
          asset: new Asset("USDC", STELLAR_TESTNET_USDC_ISSUER),
          amount: "5.0000000",
        })
      )
      .addMemo(Memo.id("948271"))
      .build();
    const res = verifyGaianStellarTx(tx.toXDR(), BASE_ORDER);
    expect(res.ok).toBe(false);
    expect(res.failures).toContain("memoTextMatch");
  });

  it("9. rejects wrong payer / sourceAccount", () => {
    const res = verifyGaianStellarTx(makeValidXdr({ payer: ATTACKER }), BASE_ORDER);
    expect(res.ok).toBe(false);
    expect(res.failures).toContain("payerMatch");
  });

  it("10. rejects operation-level source account spoofing", () => {
    const tx = new TransactionBuilder(new Account(PAYER, "1"), {
      fee: BASE_FEE,
      networkPassphrase: PASSPHRASE,
      timebounds: { minTime: NOW_SEC - 5, maxTime: NOW_SEC + 120 },
    })
      .addOperation(
        Operation.payment({
          source: ATTACKER,
          destination: DEPOSIT,
          asset: new Asset("USDC", STELLAR_TESTNET_USDC_ISSUER),
          amount: "5.0000000",
        })
      )
      .addMemo(Memo.text("GAIAN-PH-948271"))
      .build();
    const res = verifyGaianStellarTx(tx.toXDR(), BASE_ORDER);
    expect(res.ok).toBe(false);
    expect(res.failures).toContain("payerMatch");
  });

  it("11. rejects swapped destination deposit address", () => {
    const res = verifyGaianStellarTx(makeValidXdr({ depositAddress: ATTACKER }), BASE_ORDER);
    expect(res.ok).toBe(false);
    expect(res.failures).toContain("depositAddressMatch");
  });

  it("12. rejects spoofed USDC asset with wrong issuer", () => {
    const res = verifyGaianStellarTx(makeValidXdr({ assetIssuer: FAKE_ISSUER }), BASE_ORDER);
    expect(res.ok).toBe(false);
    expect(res.failures).toContain("assetMatch");
  });

  it("13. rejects native XLM when USDC is expected", () => {
    const res = verifyGaianStellarTx(makeValidXdr({ assetCode: "XLM" }), BASE_ORDER);
    expect(res.ok).toBe(false);
    expect(res.failures).toContain("assetMatch");
  });

  it("14. rejects inflated amount by even 1 stroop (5.0000001 vs 5.00)", () => {
    const res = verifyGaianStellarTx(makeValidXdr({ amount: "5.0000001" }), BASE_ORDER);
    expect(res.ok).toBe(false);
    expect(res.failures).toContain("amountExact");
  });

  it("15. rejects underpaid amount (4.99 vs 5.00)", () => {
    const res = verifyGaianStellarTx(makeValidXdr({ amount: "4.99" }), BASE_ORDER);
    expect(res.ok).toBe(false);
    expect(res.failures).toContain("amountExact");
  });

  it("16. rejects expired timeBounds (maxTime < nowEpochSec)", () => {
    const res = verifyGaianStellarTx(
      makeValidXdr({ minTimeSec: NOW_SEC - 600, maxTimeSec: NOW_SEC - 1 }),
      BASE_ORDER
    );
    expect(res.ok).toBe(false);
    expect(res.failures).toContain("notExpired");
  });

  it("17. rejects unbounded timeBounds (maxTime = 0 / infinite validity)", () => {
    const res = verifyGaianStellarTx(makeValidXdr({ minTimeSec: 0, maxTimeSec: 0 }), BASE_ORDER);
    expect(res.ok).toBe(false);
    expect(res.failures).toContain("notExpired");
  });

  it("18. rejects future minTime and expiry exceeding maxOrderExpiresAtSec", () => {
    const futureMin = verifyGaianStellarTx(
      makeValidXdr({ minTimeSec: NOW_SEC + 60, maxTimeSec: NOW_SEC + 180 }),
      BASE_ORDER
    );
    expect(futureMin.ok).toBe(false);
    expect(futureMin.failures).toContain("notExpired");

    const exceedsCap = verifyGaianStellarTx(
      makeValidXdr({ minTimeSec: NOW_SEC - 10, maxTimeSec: NOW_SEC + 999 }),
      BASE_ORDER
    );
    expect(exceedsCap.ok).toBe(false);
    expect(exceedsCap.failures).toContain("notExpired");
  });

  it("19. rejects multi-operation injection, non-payment ops, FeeBump envelopes, and garbage XDR", () => {
    const usdc = new Asset("USDC", STELLAR_TESTNET_USDC_ISSUER);
    const multiOpTx = new TransactionBuilder(new Account(PAYER, "1"), {
      fee: BASE_FEE,
      networkPassphrase: PASSPHRASE,
      timebounds: { minTime: NOW_SEC - 5, maxTime: NOW_SEC + 120 },
    })
      .addOperation(Operation.payment({ destination: DEPOSIT, asset: usdc, amount: "5.0000000" }))
      .addOperation(
        Operation.payment({ destination: ATTACKER, asset: usdc, amount: "500.0000000" })
      )
      .addMemo(Memo.text("GAIAN-PH-948271"))
      .build();
    const multiRes = verifyGaianStellarTx(multiOpTx.toXDR(), BASE_ORDER);
    expect(multiRes.ok).toBe(false);
    expect(multiRes.failures).toContain("depositAddressMatch");

    const dataOpTx = new TransactionBuilder(new Account(PAYER, "1"), {
      fee: BASE_FEE,
      networkPassphrase: PASSPHRASE,
      timebounds: { minTime: NOW_SEC - 5, maxTime: NOW_SEC + 120 },
    })
      .addOperation(Operation.manageData({ name: "trap", value: "1" }))
      .addMemo(Memo.text("GAIAN-PH-948271"))
      .build();
    expect(verifyGaianStellarTx(dataOpTx.toXDR(), BASE_ORDER).ok).toBe(false);

    const feeBump = TransactionBuilder.buildFeeBumpTransaction(
      ATTACKER,
      "200",
      TransactionBuilder.fromXDR(makeValidXdr(), PASSPHRASE) as never,
      PASSPHRASE
    );
    expect(verifyGaianStellarTx(feeBump.toXDR(), BASE_ORDER).ok).toBe(false);

    const garbage = verifyGaianStellarTx("not-valid-base64-xdr!!!", BASE_ORDER);
    expect(garbage.ok).toBe(false);
    expect(garbage.failures).toHaveLength(6);
  });
});
