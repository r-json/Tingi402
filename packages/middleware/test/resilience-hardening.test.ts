import { describe, expect, it, vi } from "vitest";
import {
  createTrustlessWorkClient,
  isTransientTransportError,
  withTransientRetry,
} from "../src/index.js";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("Resilience Hardening — Trustless Work Client Retries & Non-Duplicate Broadcasts", () => {
  it("retries transient 503/429 responses on balance reads and succeeds cleanly", async () => {
    const fetchMock = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValueOnce(jsonResponse({ message: "upstream busy" }, 503))
      .mockResolvedValueOnce(jsonResponse({ message: "rate limited" }, 429))
      .mockResolvedValueOnce(jsonResponse([{ address: "C123", balance: 1.0 }], 200));

    const client = createTrustlessWorkClient({
      apiKey: "test-key",
      fetchImpl: fetchMock,
      maxRetries: 2,
      retryDelayMs: 0,
      timeoutMs: 5_000,
    });

    const balances = await client.getEscrowBalances(["C123"]);
    expect(balances).toEqual([{ address: "C123", balance: 1.0 }]);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("retries transient network rejection on unsigned XDR builder endpoints", async () => {
    const fetchMock = vi
      .fn<typeof globalThis.fetch>()
      .mockRejectedValueOnce(new Error("socket hang up"))
      .mockResolvedValueOnce(
        jsonResponse({ status: "SUCCESS", unsignedTransaction: "AAAA..." }, 200)
      );

    const client = createTrustlessWorkClient({
      apiKey: "test-key",
      fetchImpl: fetchMock,
      maxRetries: 2,
      retryDelayMs: 0,
      timeoutMs: 5_000,
    });

    const res = await client.fundEscrow({ contractId: "C123", signer: "G123", amount: 1 });
    expect(res.status).toBe("SUCCESS");
    expect(res.unsignedTransaction).toBe("AAAA...");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("does NOT blind-retry /helper/send-transaction on 503 to prevent duplicate submission", async () => {
    const fetchMock = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValue(jsonResponse({ message: "gateway timeout" }, 503));

    const client = createTrustlessWorkClient({
      apiKey: "test-key",
      fetchImpl: fetchMock,
      maxRetries: 2,
      retryDelayMs: 0,
      timeoutMs: 5_000,
    });

    await expect(client.sendTransaction("SIGNED_XDR")).rejects.toThrow(/503.*gateway timeout/);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("fails immediately without retries on non-retryable 400 validation errors", async () => {
    const fetchMock = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValue(jsonResponse({ message: "invalid contractId" }, 400));

    const client = createTrustlessWorkClient({
      apiKey: "test-key",
      fetchImpl: fetchMock,
      maxRetries: 2,
      retryDelayMs: 0,
      timeoutMs: 5_000,
    });

    await expect(client.getEscrowBalances(["BAD"])).rejects.toThrow(/400.*invalid contractId/);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("Resilience Hardening — Transient RPC Retry Helper", () => {
  it("retries once on transient 503/timeout transport error and returns value", async () => {
    const op = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new Error("RPC 503 temporarily unavailable"))
      .mockResolvedValueOnce("ok");

    const res = await withTransientRetry(op, { maxRetries: 1, delayMs: 0 });
    expect(res).toBe("ok");
    expect(op).toHaveBeenCalledTimes(2);
  });

  it("does NOT retry deterministic contract simulation or validation errors", async () => {
    const op = vi
      .fn<() => Promise<string>>()
      .mockRejectedValue(new Error("HostError: Error(Contract, #4)"));

    await expect(withTransientRetry(op, { maxRetries: 2, delayMs: 0 })).rejects.toThrow(
      /Error\(Contract, #4\)/
    );
    expect(op).toHaveBeenCalledTimes(1);
  });

  it("classifies transport errors cleanly via isTransientTransportError", () => {
    expect(isTransientTransportError(new Error("fetch failed: ECONNRESET"))).toBe(true);
    expect(isTransientTransportError(new Error("HTTP 429 rate limited"))).toBe(true);
    expect(isTransientTransportError(new Error("Invalid Stellar G... public key"))).toBe(false);
  });
});
