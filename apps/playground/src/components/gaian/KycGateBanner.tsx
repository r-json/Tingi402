"use client";

import { CheckCircle2, Info } from "lucide-react";
import type { GaianVerifyResponse } from "./types";

function ParsedQrRow({ result }: { result: GaianVerifyResponse }) {
  const { qrInfo } = result;
  if (!qrInfo) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-xs">
      <div className="flex items-center gap-2 text-emerald-200">
        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
        <span>
          Live Gaian v2 <code className="font-mono">parseQr</code> verified:{" "}
          <strong>{qrInfo.qrProvider.toUpperCase()}</strong> ({qrInfo.bankBin} ·{" "}
          {qrInfo.accountNumber} · {qrInfo.country})
        </span>
      </div>
      {result.parseQrRequestId && (
        <span className="font-mono text-[10px] text-emerald-300/80">
          req: {result.parseQrRequestId.slice(0, 14)}...
        </span>
      )}
    </div>
  );
}

function KycGateNotice({ quoteOutcome }: { quoteOutcome: GaianVerifyResponse["quoteOutcome"] }) {
  if (quoteOutcome?.errorCode !== "gaian_kyc_required") return null;
  return (
    <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs text-amber-100">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-semibold text-amber-300">
          <Info className="h-4 w-4" />
          <span>
            Honest KYC Gate: <code className="font-mono">gaian_kyc_required</code>
          </span>
        </div>
        <span className="rounded-full border border-amber-400/40 bg-amber-500/20 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-amber-200">
          Verified Offline Replay Mode
        </span>
      </div>
      <p className="mt-1.5 text-amber-200/90">
        Live <code className="font-mono">parseQr</code> &amp;{" "}
        <code className="font-mono">exchange-rate</code> succeeded on Gaian v2 production.{" "}
        <code className="font-mono">quote/placeOrder</code> returned{" "}
        <code className="font-mono">
          {quoteOutcome.upstreamStatus ?? 403} {quoteOutcome.upstreamCode}
        </code>{" "}
        without production KYC—so Tingi402 runs the 6-point verifier on a real Stellar Testnet XDR
        matching your live QR + FX quote.
      </p>
    </div>
  );
}

export function KycGateBanner({ result }: { result: GaianVerifyResponse }) {
  return (
    <div className="space-y-3 rounded-xl border border-zinc-800/90 bg-[#111114] p-5">
      <ParsedQrRow result={result} />
      <KycGateNotice quoteOutcome={result.quoteOutcome} />
    </div>
  );
}
