"use client";

import { useCallback, useEffect, useState } from "react";

interface FreighterInjectedApi {
  isConnected?: () => Promise<boolean | { isConnected?: boolean }>;
  requestAccess?: () => Promise<string | { address?: string; error?: string }>;
  getAddress?: () => Promise<{ address?: string; error?: string }>;
  getPublicKey?: () => Promise<string>;
}

declare global {
  interface Window {
    freighterApi?: FreighterInjectedApi;
  }
}

function parseAddressResult(res: unknown): string | null {
  if (typeof res === "string") return res.startsWith("G") ? res : null;
  if (!res || typeof res !== "object") return null;
  const obj = res as { address?: unknown; error?: unknown };
  if (typeof obj.error === "string" && obj.error) throw new Error(obj.error);
  return typeof obj.address === "string" && obj.address.startsWith("G") ? obj.address : null;
}

async function resolveFreighterAddress(api: FreighterInjectedApi): Promise<string> {
  const candidates: Array<(() => Promise<unknown>) | undefined> = [
    api.requestAccess,
    api.getAddress,
    api.getPublicKey,
  ];
  for (const getter of candidates) {
    if (typeof getter !== "function") continue;
    const address = parseAddressResult(await getter());
    if (address) return address;
  }
  throw new Error("Freighter did not return a Stellar G... address.");
}

export interface FreighterWalletState {
  detected: boolean;
  address: string | null;
  connecting: boolean;
  error: string | null;
  connect: () => Promise<void>;
  disconnect: () => void;
}

export function useFreighterWallet(): FreighterWalletState {
  const [detected, setDetected] = useState(false);
  const [address, setAddress] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDetected(typeof window !== "undefined" && Boolean(window.freighterApi));
  }, []);

  const connect = useCallback(async () => {
    const api = typeof window !== "undefined" ? window.freighterApi : undefined;
    if (!api) {
      setError("Freighter extension not detected. Install Freighter or use Cavos / Sandbox.");
      return;
    }
    setConnecting(true);
    setError(null);
    try {
      setAddress(await resolveFreighterAddress(api));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setConnecting(false);
    }
  }, []);

  const disconnect = useCallback(() => {
    setAddress(null);
    setError(null);
  }, []);

  return { detected, address, connecting, error, connect, disconnect };
}
