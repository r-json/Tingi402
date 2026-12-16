"use client";

import { getAddress, isConnected, requestAccess } from "@stellar/freighter-api";
import { useCallback, useEffect, useState } from "react";

const DETECT_TIMEOUT_MS = 2000;

function extractFreighterError(error: unknown): string | null {
  if (!error) return null;
  if (typeof error === "string") return error;
  if (typeof error === "object" && "message" in error) {
    const msg = (error as { message?: unknown }).message;
    if (typeof msg === "string" && msg.trim()) return msg;
  }
  return "Varial (Freighter) wallet request failed.";
}

function withTimeout<T>(promise: Promise<T>, fallback: T, ms: number): Promise<T> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(fallback), ms);
    promise
      .then((value) => {
        clearTimeout(timer);
        resolve(value);
      })
      .catch(() => {
        clearTimeout(timer);
        resolve(fallback);
      });
  });
}

async function detectFreighterExtension(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  const res = await withTimeout(isConnected(), { isConnected: false }, DETECT_TIMEOUT_MS);
  return Boolean(res.isConnected);
}

async function resolveFreighterAddress(): Promise<string> {
  const access = await requestAccess();
  const accessErr = extractFreighterError(access.error);
  if (accessErr) throw new Error(accessErr);
  if (access.address && access.address.startsWith("G")) return access.address;

  const fallback = await getAddress();
  const fallbackErr = extractFreighterError(fallback.error);
  if (fallbackErr) throw new Error(fallbackErr);
  if (fallback.address && fallback.address.startsWith("G")) return fallback.address;

  throw new Error(
    "Varial (Freighter) did not return a Stellar G... address. Unlock wallet and retry."
  );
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
    let active = true;
    void detectFreighterExtension().then((ok) => {
      if (active) setDetected(ok);
    });
    return () => {
      active = false;
    };
  }, []);

  const connect = useCallback(async () => {
    setConnecting(true);
    setError(null);
    try {
      const available = await detectFreighterExtension();
      setDetected(available);
      if (!available) {
        setError(
          "Varial (formerly Freighter) extension not detected. Install or enable it and reload, or use Sandbox / Cavos."
        );
        return;
      }
      setAddress(await resolveFreighterAddress());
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
