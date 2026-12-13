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
    title: "Your Wallet",
    description: "Confirms money leaves only your own developer account.",
  },
  {
    key: "depositAddressMatch",
    title: "Official Payout Vault",
    description: "Confirms funds go to the verified payout partner, not a fake wallet.",
  },
  {
    key: "assetMatch",
    title: "Currency is USDC",
    description: "Confirms the transfer uses official USDC and cannot swap tokens.",
  },
  {
    key: "amountExact",
    title: "Exact Amount",
    description: "Confirms the withdrawal amount matches your quote to the last cent.",
  },
  {
    key: "memoTextMatch",
    title: "Exact Order ID",
    description: "Confirms the payout routing ID matches your QR order—no silent swaps.",
  },
  {
    key: "notExpired",
    title: "Quote Still Valid",
    description: "Confirms the exchange rate quote is fresh and has not expired.",
  },
] as const;
