"use client";

import {
  CavosProvider,
  useCavos,
  type CavosConfig,
  type CavosContextValue,
  type CavosModalConfig,
} from "@cavos/kit/react";
import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";
import type { CavosBridgeState, CavosProofResult } from "./types";

const STELLAR_TESTNET_USDC_ISSUER = "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5";

const DISABLED_STATE: CavosBridgeState = {
  enabled: false,
  isAuthenticated: false,
  isLoading: false,
  address: null,
  userEmail: null,
  userProvider: null,
  isReady: false,
  isUndeployed: false,
  isDeploying: false,
  authError: null,
  openModal: () => undefined,
  logout: () => undefined,
  activateZeroXlm: async () => {
    throw new Error("NEXT_PUBLIC_CAVOS_APP_ID is not configured.");
  },
  addUsdcTrustline: async () => {
    throw new Error("NEXT_PUBLIC_CAVOS_APP_ID is not configured.");
  },
  signOwnershipProof: async () => {
    throw new Error("NEXT_PUBLIC_CAVOS_APP_ID is not configured.");
  },
};

const CavosBridgeContext = createContext<CavosBridgeState>(DISABLED_STATE);

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function buildBridgeState(
  cavos: CavosContextValue,
  actions: Pick<CavosBridgeState, "activateZeroXlm" | "addUsdcTrustline" | "signOwnershipProof">
): CavosBridgeState {
  return {
    enabled: true,
    isAuthenticated: cavos.isAuthenticated,
    isLoading: cavos.isLoading,
    address: cavos.address,
    userEmail: cavos.user?.email ?? null,
    userProvider: cavos.user?.provider ?? null,
    isReady: cavos.walletStatus.isReady,
    isUndeployed: cavos.walletStatus.isUndeployed,
    isDeploying: cavos.walletStatus.isDeploying,
    authError: cavos.authError,
    openModal: cavos.openModal,
    logout: cavos.logout,
    ...actions,
  };
}

function CavosLiveBridge({ children }: { children: ReactNode }) {
  const cavos = useCavos();

  const activateZeroXlm = useCallback(async () => {
    if (cavos.wallet?.chain !== "stellar") throw new Error("Stellar Cavos wallet not connected.");
    await cavos.wallet.create();
  }, [cavos.wallet]);

  const addUsdcTrustline = useCallback(async (): Promise<string> => {
    if (cavos.wallet?.chain !== "stellar") throw new Error("Stellar Cavos wallet not connected.");
    if (cavos.wallet.status === "undeployed") await cavos.wallet.create();
    return cavos.wallet.addTrustline({ code: "USDC", issuer: STELLAR_TESTNET_USDC_ISSUER });
  }, [cavos.wallet]);

  const signOwnershipProof = useCallback(async (): Promise<CavosProofResult> => {
    if (!cavos.isAuthenticated || !cavos.address) {
      throw new Error("Sign in with Cavos before signing an ownership proof.");
    }
    const message = `Tingi402 Stellar Testnet Auth | ${cavos.address} | ${new Date().toISOString()}`;
    const sig = await cavos.signMessage(message);
    return {
      message,
      publicKey: sig.publicKey,
      signatureHex: bytesToHex(sig.signature),
      curve: sig.curve,
    };
  }, [cavos]);

  const value = useMemo(
    () => buildBridgeState(cavos, { activateZeroXlm, addUsdcTrustline, signOwnershipProof }),
    [activateZeroXlm, addUsdcTrustline, cavos, signOwnershipProof]
  );

  return <CavosBridgeContext.Provider value={value}>{children}</CavosBridgeContext.Provider>;
}

const CAVOS_MODAL: CavosModalConfig = {
  appName: "Tingi402",
  theme: "light",
  primaryColor: "#0f172a",
  backgroundColor: "#ffffff",
  providers: ["email", "google", "github"],
  radius: 12,
  secureStep: "off",
};

function buildCavosConfig(appId: string): CavosConfig {
  const envFlag = process.env.NEXT_PUBLIC_CAVOS_ENVIRONMENT?.trim();
  const environment = envFlag === "development" || envFlag === "production" ? envFlag : undefined;

  return {
    appId,
    ...(environment ? { environment } : {}),
    chains: ["stellar"],
    defaultChain: "stellar",
    network: "testnet",
    appSalt: "tingi402-stellar-v1",
    socialRecovery: true,
    deviceApproval: "enclave",
  };
}

export function CavosRootProvider({ children }: { children: ReactNode }) {
  const appId = process.env.NEXT_PUBLIC_CAVOS_APP_ID?.trim();
  if (!appId) {
    return (
      <CavosBridgeContext.Provider value={DISABLED_STATE}>{children}</CavosBridgeContext.Provider>
    );
  }

  return (
    <CavosProvider config={buildCavosConfig(appId)} modal={CAVOS_MODAL}>
      <CavosLiveBridge>{children}</CavosLiveBridge>
    </CavosProvider>
  );
}

export function useCavosBridge(): CavosBridgeState {
  return useContext(CavosBridgeContext);
}
