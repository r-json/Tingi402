"use client";

import { useCallback, useEffect, useState } from "react";
import { Probe402Inspector } from "./x402/Probe402Inspector";
import { ReceiptRequestForm } from "./x402/ReceiptRequestForm";
import { ReflectorOracleCard } from "./x402/ReflectorOracleCard";
import { SettlementResultCard } from "./x402/SettlementResultCard";
import {
  decodeBase64Json,
  SAMPLE_RECEIPTS,
  type DecodedPaymentRequired,
  type PaidExecutionState,
  type Probe402State,
  type ReflectorOraclePayload,
} from "./x402/types";

interface InstantX402TabProps {
  onPaymentSettled: () => void;
}

async function fetchUnpaidProbe(receiptText: string): Promise<Probe402State> {
  const res = await fetch("/api/demo/receipt-ocr", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ receiptText }),
  });
  const rawHeader = res.headers.get("PAYMENT-REQUIRED");
  const decodedHeader = rawHeader ? decodeBase64Json<DecodedPaymentRequired>(rawHeader) : null;
  return { status: res.status, rawHeader, decodedHeader, body: await res.json().catch(() => null) };
}

async function fetchPaidSettlement(receiptText: string): Promise<PaidExecutionState> {
  const res = await fetch("/api/demo/x402-pay", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ receiptText }),
  });
  const data = (await res.json()) as PaidExecutionState;
  if (!res.ok || !data.ok) throw new Error(data.message || `x402 failed (${res.status})`);
  return data;
}

function useReflectorOracle() {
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

function useX402Actions(receiptText: string, onPaymentSettled: () => void) {
  const [probing, setProbing] = useState(false);
  const [paying, setPaying] = useState(false);
  const [probeResult, setProbeResult] = useState<Probe402State | null>(null);
  const [paidResult, setPaidResult] = useState<PaidExecutionState | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const handleProbe = useCallback(async () => {
    setProbing(true);
    setActionError(null);
    try {
      setProbeResult(await fetchUnpaidProbe(receiptText));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : String(err));
    } finally {
      setProbing(false);
    }
  }, [receiptText]);

  const handlePayAndRun = useCallback(async () => {
    setPaying(true);
    setActionError(null);
    try {
      const data = await fetchPaidSettlement(receiptText);
      setPaidResult(data);
      if (data.challenge402) {
        setProbeResult({
          status: data.challenge402.status,
          rawHeader: data.challenge402.rawPaymentRequiredHeader,
          decodedHeader: data.challenge402.decodedPaymentRequired as DecodedPaymentRequired,
          body: null,
        });
      }
      onPaymentSettled();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : String(err));
    } finally {
      setPaying(false);
    }
  }, [onPaymentSettled, receiptText]);

  return { probing, paying, probeResult, paidResult, actionError, handleProbe, handlePayAndRun };
}

export function InstantX402Tab({ onPaymentSettled }: InstantX402TabProps) {
  const [receiptText, setReceiptText] = useState<string>(SAMPLE_RECEIPTS[0].text);
  const oracleState = useReflectorOracle();
  const actions = useX402Actions(receiptText, onPaymentSettled);

  return (
    <div className="space-y-5">
      <ReflectorOracleCard
        oracle={oracleState.oracle}
        loading={oracleState.loading}
        error={oracleState.error}
        onRefresh={oracleState.refresh}
      />
      <ReceiptRequestForm
        receiptText={receiptText}
        onChangeReceipt={setReceiptText}
        probing={actions.probing}
        paying={actions.paying}
        actionError={actions.actionError}
        onProbe={actions.handleProbe}
        onPayAndRun={actions.handlePayAndRun}
      />
      {actions.probeResult && <Probe402Inspector probeResult={actions.probeResult} />}
      {actions.paidResult && <SettlementResultCard paidResult={actions.paidResult} />}
    </div>
  );
}
