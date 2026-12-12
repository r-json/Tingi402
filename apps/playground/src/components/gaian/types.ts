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
