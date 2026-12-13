export type X402Stage =
  "idle" | "probing" | "probed" | "signing" | "settling" | "settled" | "error";

export type StepVisualState = "idle" | "active" | "done" | "error";

export interface ReflectorOraclePayload {
  ok: boolean;
  source: string;
  usdAmount: string;
  xlmAmount: string;
  xlmPerUsd: number;
  quote: {
    pair: string;
    priceUsd: number;
    priceDecimalString: string;
    rawPrice: string;
    decimals: number;
    timestampSeconds: number;
    updatedAtIso: string;
    contractId: string;
    network: string;
  };
  fxReference?: Array<{
    pair: string;
    asset: string;
    priceUsd: number;
    unitsPerUsd: number | null;
    contractId: string;
    updatedAtIso: string;
  }>;
  message?: string;
}

export interface DecodedPaymentRequired {
  x402Version?: number;
  error?: string;
  resource?: { url?: string; description?: string; mimeType?: string };
  accepts?: Array<{
    scheme: string;
    network: string;
    asset: string;
    amount: string;
    payTo: string;
    maxTimeoutSeconds: number;
    extra?: Record<string, unknown>;
  }>;
}

export interface Probe402State {
  status: number;
  rawHeader: string | null;
  decodedHeader: DecodedPaymentRequired | null;
  body: unknown;
}

export interface PaidExecutionState {
  ok: boolean;
  elapsedMs: number;
  challenge402: {
    status: number;
    rawPaymentRequiredHeader: string | null;
    decodedPaymentRequired: unknown;
  } | null;
  signatureTrace: {
    headerLength: number;
    x402Version: number;
    network: string;
    scheme: string;
    amountAtomic: string;
    asset: string;
    payTo: string;
    txPreview: string;
  } | null;
  settlement: {
    status: number;
    txHash: string | null;
    explorerUrl: string | null;
    rawPaymentResponseHeader: string | null;
    decodedPaymentResponse: Record<string, unknown> | null;
  };
  balances: {
    buyerBefore: { usdcBalance: string | null; xlmBalance: string } | null;
    buyerAfter: { usdcBalance: string | null; xlmBalance: string } | null;
    sellerBefore: { usdcBalance: string | null } | null;
    sellerAfter: { usdcBalance: string | null } | null;
  };
  apiResponse: {
    ok: boolean;
    service: string;
    parsed: {
      merchant: string;
      branch: string;
      birTin: string;
      orNumber: string;
      currency: string;
      items: Array<{ name: string; qty: number; unitPricePhp: number; lineTotalPhp: number }>;
      vatableSalesPhp: number;
      vat12Php: number;
      totalPhp: number;
      confidence: number;
      sha256InputFingerprint: string;
    };
    payment: Record<string, unknown>;
  } | null;
  message?: string;
}

export const SAMPLE_RECEIPTS = [
  {
    id: "jollibee",
    label: "Jollibee BGC",
    text: [
      "JOLLIBEE FOODS CORPORATION",
      "Bonifacio High Street Branch, Taguig",
      "TIN: 000-388-771-000 VAT",
      "OR NO: OR-2026-49102",
      "1x Chickenjoy 2pc w/ Rice PHP 179.00",
      "1x Jolly Spaghetti Regular PHP 66.00",
      "TOTAL PHP 245.00",
    ].join("\n"),
  },
  {
    id: "mercury",
    label: "Mercury Drug Makati",
    text: [
      "MERCURY DRUG CORPORATION",
      "Ayala Avenue Makati Branch",
      "TIN: 000-156-290-014 VAT",
      "OR NO: SI-2026-88310",
      "2x Biogesic 500mg Strip PHP 92.00",
      "1x Vitamin C 500mg Box PHP 348.00",
      "TOTAL PHP 440.00",
    ].join("\n"),
  },
  {
    id: "7eleven",
    label: "7-Eleven Ortigas",
    text: [
      "PHILIPPINE SEVEN CORPORATION",
      "Emerald Ave Ortigas Branch",
      "TIN: 000-390-189-022 VAT",
      "OR NO: OR-2026-10944",
      "1x City Blends Brewed Coffee PHP 49.00",
      "2x Pork Siopao Jumbo PHP 98.00",
      "TOTAL PHP 147.00",
    ].join("\n"),
  },
] as const;

export function decodeBase64Json<T>(raw: string): T | null {
  try {
    const binary = atob(raw);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes)) as T;
  } catch {
    return null;
  }
}
