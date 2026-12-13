"use client";

import { ArrowRight, Check } from "lucide-react";
import { Fragment } from "react";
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
    ? "bg-[#2563EB] text-white"
    : "border border-slate-300 bg-white text-slate-600";
  return (
    <span
      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold ${cls}`}
    >
      {stepNumber}
    </span>
  );
}

function StoryStepButton(props: {
  item: StoryStepMeta;
  active: boolean;
  done: boolean;
  onClick: () => void;
}) {
  const cardCls = props.active
    ? "border-[#2563EB] bg-white shadow-card ring-1 ring-blue-100"
    : "border-slate-900/[0.08] bg-white/70 hover:border-slate-300 hover:bg-white";
  const titleCls = props.active ? "text-[#1D4ED8]" : "text-slate-900";

  return (
    <button
      type="button"
      onClick={props.onClick}
      className={`flex min-w-0 flex-1 items-center gap-3 rounded-xl border px-4 py-3 text-left transition ${cardCls}`}
    >
      <StepBadgeIcon stepNumber={props.item.stepNumber} active={props.active} done={props.done} />
      <div className="min-w-0">
        <div className={`truncate text-xs font-semibold sm:text-sm ${titleCls}`}>
          {props.item.shortTitle}
        </div>
        <div className="mt-0.5 truncate text-[11px] text-slate-500">{props.item.tagline}</div>
      </div>
    </button>
  );
}

export function StepStoryHeader({ activeModule, completed, onSelectModule }: StepStoryHeaderProps) {
  return (
    <nav aria-label="3-Step Demo Story" className="border-b border-slate-900/[0.07] bg-[#F8FAFC]">
      <div className="mx-auto max-w-[1440px] px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-stretch gap-2.5 md:flex-row md:items-center">
          {STORY_STEPS.map((item, idx) => (
            <Fragment key={item.id}>
              <StoryStepButton
                item={item}
                active={activeModule === item.id}
                done={completed[item.id]}
                onClick={() => onSelectModule(item.id)}
              />
              {idx < STORY_STEPS.length - 1 && (
                <ArrowRight
                  className="hidden h-4 w-4 shrink-0 text-slate-300 md:block"
                  aria-hidden
                />
              )}
            </Fragment>
          ))}
        </div>
      </div>
    </nav>
  );
}
