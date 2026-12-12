import {
  decodePaymentRequiredHeader,
  decodePaymentResponseHeader,
  decodePaymentSignatureHeader,
} from "@x402/core/http";
import { wrapFetchWithPaymentFromConfig } from "@x402/fetch";
import {
  createEd25519Signer,
  STELLAR_TESTNET_CAIP2,
  type ClientStellarSigner,
  type RpcConfig,
} from "@x402/stellar";
import { ExactStellarScheme as ExactStellarClientScheme } from "@x402/stellar/exact/client";
import type { Tingi402Network } from "./types.js";

export interface CreateTingi402FetchClientOptions {
  /** Stellar Ed25519 secret key (S...) or custom ClientStellarSigner (e.g. Cavos/Freighter). */
  signer: string | ClientStellarSigner;
  /** Stellar CAIP-2 network identifier (defaults to "stellar:testnet"). */
  network?: Tingi402Network;
  /** Optional custom Soroban RPC / Horizon config. */
  rpcConfig?: RpcConfig;
  /** Per-payment USD spend cap enforced client-side before signing (defaults to "$1.00"). */
  maxAmountPerPayment?: string;
  /** Custom fetch implementation (defaults to globalThis.fetch). */
  fetchImpl?: typeof globalThis.fetch;
}

export function createTingi402FetchClient(
  options: CreateTingi402FetchClientOptions
): (input: RequestInfo | URL, init?: RequestInit) => Promise<Response> {
  const network = options.network ?? STELLAR_TESTNET_CAIP2;
  const signer: ClientStellarSigner =
    typeof options.signer === "string"
      ? createEd25519Signer(options.signer, network)
      : options.signer;

  const stellarClientScheme = new ExactStellarClientScheme(signer, options.rpcConfig);

  return wrapFetchWithPaymentFromConfig(options.fetchImpl ?? globalThis.fetch, {
    schemes: [{ network, client: stellarClientScheme }],
    spendControls: {
      maxAmountPerPayment: options.maxAmountPerPayment ?? "$1.00",
    },
  });
}

export { decodePaymentRequiredHeader, decodePaymentResponseHeader, decodePaymentSignatureHeader };
