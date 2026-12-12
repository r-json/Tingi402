import { scValToNative } from "@stellar/stellar-sdk";
import { describe, expect, it } from "vitest";
import { decodeSep40Price, encodeReflectorAssetScVal } from "../src/reflector.js";

describe("Reflector SEP-40 helpers", () => {
  it("decodes 14-decimal i128 SEP-40 prices without precision loss", () => {
    const decoded = decodeSep40Price(12344505150181n, 14);
    expect(decoded.decimalString).toBe("0.12344505150181");
    expect(decoded.numeric).toBeCloseTo(0.12344505150181, 10);
  });

  it("handles exact integer and trailing-zero prices cleanly", () => {
    expect(decodeSep40Price(100000000000000n, 14)).toEqual({
      decimalString: "1",
      numeric: 1,
    });
    expect(decodeSep40Price(25000000000000n, 14)).toEqual({
      decimalString: "0.25",
      numeric: 0.25,
    });
  });

  it("rejects out-of-range decimal exponents", () => {
    expect(() => decodeSep40Price(100n, -1)).toThrow();
    expect(() => decodeSep40Price(100n, 40)).toThrow();
  });

  it("encodes Asset::Other(Symbol) ScVal vector for XLM", () => {
    const scVal = encodeReflectorAssetScVal({ type: "Other", symbol: "xlm" });
    expect(scValToNative(scVal)).toEqual(["Other", "XLM"]);
  });
});
