export interface GaianRateUi {
  country: string;
  fiatCurrency: string;
  settlementCurrency: string;
  routeId: number;
  exchangeRate: string;
  capturedAt: string;
}

export interface GaianQrInfoUi {
  isValid: boolean;
  country: string;
  qrProvider: string;
  bankBin: string;
  accountNumber: string;
  beneficiaryName: string;
}

export interface GaianCheckUi {
  passed: boolean;
  label: string;
  expected: string;
  actual: string;
  detail: string;
}

export interface GaianAuditUi {
  ok: boolean;
  networkPassphrase: string;
  txHash: string | null;
  operationCount: number;
  operationType: string | null;
  checks: Record<string, GaianCheckUi>;
  failures: string[];
  summary: string;
}

export interface GaianVerifyResponse {
  ok: boolean;
  message?: string;
  chainId?: number;
  environment?: string;
  executionMode?: "live-gaian" | "verified-offline-replay";
  qrInfo?: GaianQrInfoUi;
  parseQrRequestId?: string;
  rate?: GaianRateUi | null;
  usdcAmount?: string;
  fiatAmount?: number;
  quoteOutcome?: {
    liveQuoted: boolean;
    errorCode?: string;
    upstreamStatus?: number | null;
    upstreamCode?: string;
    upstreamMessage?: string;
  };
  replayOrder?: {
    depositAddress: string;
    memoText: string;
    expiresAtIso: string;
    payer: string;
  };
  tamper?: {
    tamperedXdr: string;
    originalMemo: string;
    tamperedMemo: string;
  } | null;
  candidateXdr?: string;
  audit?: GaianAuditUi;
}

export interface PolicyRuleMeta {
  key: string;
  title: string;
  description: string;
}

export const POLICY_RULES: readonly PolicyRuleMeta[] = [
  {
    key: "payerMatch",
    title: "Payer Account",
    description: "Transaction source matches authorized Stellar wallet.",
  },
  {
    key: "depositAddressMatch",
    title: "Deposit Address",
    description: "Payment destination matches Gaian settlement address.",
  },
  {
    key: "assetMatch",
    title: "Asset (USDC)",
    description: "Strict Stellar USDC asset code and issuer verification.",
  },
  {
    key: "amountExact",
    title: "Exact Amount",
    description: "Stroop-level amount matches approved payout quote.",
  },
  {
    key: "memoTextMatch",
    title: "Order Memo",
    description: "Exact MEMO_TEXT matches order routing reference.",
  },
  {
    key: "notExpired",
    title: "Quote Expiry",
    description: "Valid timebounds within active quote expiry window.",
  },
] as const;
