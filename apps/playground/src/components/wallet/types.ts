export type SignerMode = "sandbox" | "cavos" | "freighter";

export interface WalletAccountInfo {
  address: string;
  funded: boolean;
  xlmBalance: string;
  usdcBalance: string | null;
  hasUsdcTrustline: boolean;
  explorerUrl: string;
}

export interface WalletStatusResponse {
  ok: boolean;
  network: string;
  facilitatorUrl: string;
  facilitatorConfigured: boolean;
  cavosConfigured?: boolean;
  usdcSac: string;
  slaRegistryContractId?: string | null;
  slaRegistryExplorerUrl?: string | null;
  slaRegistryLabUrl?: string | null;
  buyer: WalletAccountInfo | null;
  seller: WalletAccountInfo | null;
}

export interface LedgerDeltaEvent {
  id: number;
  buyerLabel?: string;
  buyerTone?: "emerald" | "amber" | "slate";
  sellerLabel?: string;
  sellerTone?: "emerald" | "slate";
}

export interface CavosProofResult {
  message: string;
  publicKey: string;
  signatureHex: string;
  curve: string;
}

export interface CavosBridgeState {
  enabled: boolean;
  isAuthenticated: boolean;
  isLoading: boolean;
  address: string | null;
  userEmail: string | null;
  userProvider: string | null;
  isReady: boolean;
  isUndeployed: boolean;
  isDeploying: boolean;
  authError: string | null;
  openModal: () => void;
  logout: () => void;
  activateZeroXlm: () => Promise<void>;
  addUsdcTrustline: () => Promise<string>;
  signOwnershipProof: () => Promise<CavosProofResult>;
}
