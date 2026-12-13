"use client";

import { motion } from "framer-motion";
import { Check } from "lucide-react";
import {
  STORY_STEPS,
  type CompletedStepsMap,
  type ConsoleModuleId,
  type StoryStepMeta,
} from "./types";

interface StepStoryHeaderProps {
  activeModule: ConsoleModuleId;
  completed: CompletedStepsMap;
  onSelectModule: (id: ConsoleModuleId) => void;
}

function StepBadgeIcon({
  stepNumber,
  active,
  done,
}: {
  stepNumber: number;
  active: boolean;
  done: boolean;
}) {
  if (done) {
    return (
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
        <Check className="h-3.5 w-3.5" />
      </span>
    );
  }
  const cls = active
    ? "bg-[#FA5D19] text-white"
    : "border border-neutral-300 bg-white text-[#52525B]";
  return (
    <span
      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold ${cls}`}
    >
      {stepNumber}
    </span>
  );
}

function StoryStepPill(props: {
  item: StoryStepMeta;
  active: boolean;
  done: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={props.onClick}
      className={`relative flex min-w-0 flex-1 items-center gap-3 rounded-xl px-4 py-2.5 text-left transition ${
        props.active ? "text-[#0A0A0A]" : "text-[#52525B] hover:text-[#0A0A0A]"
      }`}
    >
      {props.active && (
        <motion.span
          layoutId="console-step-pill"
          transition={{ type: "spring", stiffness: 430, damping: 32 }}
          className="absolute inset-0 rounded-xl border border-neutral-200/90 bg-white shadow-xs"
        />
      )}
      <div className="relative z-10 flex min-w-0 items-center gap-3">
        <StepBadgeIcon stepNumber={props.item.stepNumber} active={props.active} done={props.done} />
        <div className="min-w-0">
          <div className="truncate text-xs font-semibold sm:text-[13px]">
            {props.item.shortTitle}
          </div>
          <div className="mt-0.5 truncate text-[11px] text-[#52525B]">{props.item.tagline}</div>
        </div>
      </div>
    </button>
  );
}

export function StepStoryHeader({ activeModule, completed, onSelectModule }: StepStoryHeaderProps) {
  return (
    <nav
      aria-label="3-Step Demo Story"
      className="border-b border-dashed border-neutral-200 bg-[#FAFAFA]"
    >
      <div className="mx-auto max-w-[1360px] px-4 py-3.5 sm:px-6">
        <div className="flex flex-col items-stretch gap-1.5 rounded-2xl border border-neutral-200/80 bg-[#F2F2F4] p-1.5 md:flex-row">
          {STORY_STEPS.map((item) => (
            <StoryStepPill
              key={item.id}
              item={item}
              active={activeModule === item.id}
              done={completed[item.id]}
              onClick={() => onSelectModule(item.id)}
            />
          ))}
        </div>
      </div>
    </nav>
  );
}
