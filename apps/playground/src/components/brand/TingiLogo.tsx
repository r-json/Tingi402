interface TingiLogoProps {
  showTestnetPill?: boolean;
  dark?: boolean;
  compact?: boolean;
}

export function TingiMarkSvg({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden
    >
      <rect width="28" height="28" rx="7" fill="#09090B" />
      <rect x="5.5" y="6.5" width="17" height="3.2" rx="1.2" fill="#FFFFFF" />
      <rect x="11.8" y="9.7" width="4.4" height="11.8" rx="1.2" fill="#FFFFFF" />
      <rect x="5.5" y="12.5" width="4.5" height="9" rx="1.2" fill="#2563EB" />
      <rect x="18" y="12.5" width="4.5" height="4.2" rx="1.2" fill="#3B82F6" />
      <rect x="18" y="18.2" width="4.5" height="3.3" rx="1.2" fill="#10B981" />
    </svg>
  );
}

export function TingiLogo({ showTestnetPill, dark, compact }: TingiLogoProps) {
  const titleCls = dark ? "text-white" : "text-slate-950";
  const pillCls = dark
    ? "border-slate-700 bg-slate-800/80 text-slate-300"
    : "border-blue-200/80 bg-[#EFF6FF] text-[#1D4ED8]";

  return (
    <span className="inline-flex items-center gap-2.5">
      <TingiMarkSvg className={compact ? "h-7 w-7 shrink-0" : "h-8 w-8 shrink-0"} />
      <span
        className={`font-semibold tracking-[-0.025em] ${compact ? "text-sm" : "text-[15px]"} ${titleCls}`}
      >
        Tingi<span className="text-[#2563EB]">402</span>
      </span>
      {showTestnetPill && (
        <span
          className={`hidden whitespace-nowrap rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium tracking-wide sm:inline-flex sm:items-center sm:gap-1.5 ${pillCls}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Stellar Testnet
        </span>
      )}
    </span>
  );
}
