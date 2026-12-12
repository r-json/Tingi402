"use client";

import { useCallback, useState } from "react";
import type { CavosBridgeState, CavosProofResult, WalletAccountInfo } from "./types";

async function postFriendbotFaucet(
  address: string
): Promise<{ note: string; account?: WalletAccountInfo }> {
  const res = await fetch("/api/wallet/faucet", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ address }),
  });
  const data = (await res.json()) as {
    ok?: boolean;
    note?: string;
    message?: string;
    account?: WalletAccountInfo;
  };
  if (!res.ok || !data.ok) throw new Error(data.message || "Friendbot funding failed.");
  return { note: data.note || "Funded Testnet XLM via Friendbot.", account: data.account };
}

function useActionRunner() {
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [actionNote, setActionNote] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const runAction = useCallback(async (tag: string, fn: () => Promise<string>) => {
    setBusyAction(tag);
    setActionError(null);
    try {
      setActionNote(await fn());
    } catch (err) {
      setActionError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusyAction(null);
    }
  }, []);

  return { busyAction, actionNote, actionError, runAction };
}

function useCavosHandlers(
  runAction: (tag: string, fn: () => Promise<string>) => Promise<void>,
  cavos: CavosBridgeState,
  refreshAll: () => void
) {
  const [proof, setProof] = useState<CavosProofResult | null>(null);
  const onActivateCavos = useCallback(
    () =>
      void runAction("activate", async () => {
        await cavos.activateZeroXlm();
        refreshAll();
        return "Cavos Stellar account activated on-chain (0 XLM sponsored).";
      }),
    [cavos, refreshAll, runAction]
  );
  const onAddCavosUsdc = useCallback(
    () =>
      void runAction("trustline", async () => {
        const tx = await cavos.addUsdcTrustline();
        refreshAll();
        return `Gasless Testnet USDC trustline added (tx ${tx.slice(0, 12)}...).`;
      }),
    [cavos, refreshAll, runAction]
  );
  const onSignCavosProof = useCallback(
    () =>
      void runAction("proof", async () => {
        const signed = await cavos.signOwnershipProof();
        setProof(signed);
        return `Signed ${signed.curve} proof from ${signed.publicKey.slice(0, 8)}...`;
      }),
    [cavos, runAction]
  );
  return { proof, onActivateCavos, onAddCavosUsdc, onSignCavosProof };
}

export function useWalletBarActions(params: {
  cavos: CavosBridgeState;
  setExternal: (acc: WalletAccountInfo | null) => void;
  refreshAll: () => void;
}) {
  const { busyAction, actionNote, actionError, runAction } = useActionRunner();
  const cavosHandlers = useCavosHandlers(runAction, params.cavos, params.refreshAll);

  const onFundFriendbot = useCallback(
    (address: string) =>
      void runAction("faucet", async () => {
        const res = await postFriendbotFaucet(address);
        if (res.account) params.setExternal(res.account);
        return res.note;
      }),
    [params, runAction]
  );

  return { busyAction, actionNote, actionError, onFundFriendbot, ...cavosHandlers };
}
