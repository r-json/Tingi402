"use client";

import { motion } from "framer-motion";

const CORNER_TAGS = [
  { label: "[ $0.01 ]", pos: "left-6 top-8 sm:left-10" },
  { label: "[ 200 OK ]", pos: "right-6 top-8 sm:right-10" },
  { label: "[ PHP ]", pos: "bottom-8 left-6 sm:left-10" },
  { label: "[ .TS ]", pos: "bottom-8 right-6 sm:right-10" },
] as const;

function FourPointSparkle({ className, delay }: { className: string; delay: number }) {
  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      className={`pointer-events-none absolute h-4 w-4 text-[#FA5D19] ${className}`}
      aria-hidden
      animate={{ opacity: [0.45, 1, 0.45], scale: [0.92, 1.08, 0.92] }}
      transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut", delay }}
    >
      <path
        d="M12 1.5L14.2 9.8L22.5 12L14.2 14.2L12 22.5L9.8 14.2L1.5 12L9.8 9.8L12 1.5Z"
        fill="currentColor"
      />
    </motion.svg>
  );
}

export function BlueprintHeroGrid() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <div className="bg-blueprint-grid absolute inset-0" />
      <div className="bg-blueprint-dots absolute inset-0 opacity-65" />
      <div className="bg-dot-flank absolute inset-y-0 left-0 hidden w-24 opacity-50 xl:block" />
      <div className="bg-dot-flank absolute inset-y-0 right-0 hidden w-24 opacity-50 xl:block" />
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 75% 60% at 50% 42%, rgba(255,255,255,0.88) 18%, rgba(255,255,255,0.22) 68%, rgba(255,255,255,0.92) 100%)",
        }}
      />
      {CORNER_TAGS.map((tag) => (
        <span
          key={tag.label}
          className={`absolute hidden font-mono text-[11px] font-medium tracking-wider text-neutral-400 md:block ${tag.pos}`}
        >
          {tag.label}
        </span>
      ))}
      <FourPointSparkle className="left-[16%] top-[28%] hidden lg:block" delay={0} />
      <FourPointSparkle className="right-[16%] top-[44%] hidden lg:block" delay={1.6} />
    </div>
  );
}
