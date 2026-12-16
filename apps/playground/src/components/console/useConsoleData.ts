"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { GaianRateUi } from "../gaian/types";
import { useCavosBridge } from "../wallet/CavosRootProvider";
import type {
  LedgerDeltaEvent,
  SignerMode,
  WalletAccountInfo,
  WalletStatusResponse,
} from "../wallet/types";
import { useFreighterWallet } from "../wallet/useFreighterWallet";
import { useWalletBarActions } from "../wallet/useWalletBarActions";
import type { ReflectorOraclePayload } from "../x402/types";

export function useWalletLedger() {
  const [status, setStatus] = useState<WalletStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [delta, setDelta] = useState<LedgerDeltaEvent | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/wallet/status", { cache: "no-store" });
      if (res.ok) setStatus((await res.json()) as WalletStatusResponse);
    } catch {
      // Preserve last known ledger snapshot on transient offline hiccups
    } finally {
      setLoading(false);
    }
  }, []);

  const triggerDelta = useCallback((event: Omit<LedgerDeltaEvent, "id">) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setDelta({ ...event, id: Date.now() });
    timerRef.current = setTimeout(() => setDelta(null), 9000);
  }, []);

  useEffect(() => {
    void refresh();
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [refresh]);

  return { status, loading, delta, refresh, triggerDelta };
}

export function useReflectorPricing() {
  const [oracle, setOracle] = useState<ReflectorOraclePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/oracle/xlm-usd?usd=0.01", { cache: "no-store" });
      const data = (await res.json()) as ReflectorOraclePayload;
      if (!res.ok || !data.ok) throw new Error(data.message || `Oracle HTTP ${res.status}`);
      setOracle(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { oracle, loading, error, refresh };
}

export function useGaianLiveRate() {
  const [liveRate, setLiveRate] = useState<GaianRateUi | null>(null);
  const [loadingRate, setLoadingRate] = useState(true);

  useEffect(() => {
    let active = true;
    void fetch("/api/gaian/rate?country=PH&amountUsd=5.00", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { ok?: boolean; rate?: GaianRateUi | null } | null) => {
        if (active && data?.ok) setLiveRate(data.rate ?? null);
      })
      .catch(() => null)
      .finally(() => {
        if (active) setLoadingRate(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return { liveRate, setLiveRate, loadingRate };
}

function useExternalAccountSummary(address: string | null) {
  const [account, setAccount] = useState<WalletAccountInfo | null>(null);

  const refreshExternal = useCallback(async () => {
    if (!address) {
      setAccount(null);
      return;
    }
    const res = await fetch(`/api/wallet/account?address=${encodeURIComponent(address)}`, {
      cache: "no-store",
    }).catch(() => null);
    if (!res?.ok) return;
    const data = (await res.json()) as { ok?: boolean; account?: WalletAccountInfo };
    if (data.ok && data.account) setAccount(data.account);
  }, [address]);

  useEffect(() => {
    void refreshExternal();
  }, [refreshExternal]);

  return { account, setAccount, refreshExternal };
}

export function useExternalWalletModel(onRefreshLedger: () => void) {
  const cavos = useCavosBridge();
  const freighter = useFreighterWallet();
  const [mode, setMode] = useState<SignerMode>("sandbox");

  useEffect(() => {
    if (cavos.isAuthenticated && cavos.address) setMode("cavos");
  }, [cavos.address, cavos.isAuthenticated]);

  const externalAddr =
    mode === "cavos" ? cavos.address : mode === "freighter" ? freighter.address : null;
  const external = useExternalAccountSummary(externalAddr);

  const refreshAll = useCallback(() => {
    onRefreshLedger();
    void external.refreshExternal();
  }, [external, onRefreshLedger]);

  const actions = useWalletBarActions({ cavos, setExternal: external.setAccount, refreshAll });

  return {
    cavos,
    freighter,
    mode,
    setMode,
    externalAccount: external.account,
    refreshAll,
    actions,
  };
}
