import { Sparkles } from "lucide-react";

interface StepHeaderBannerProps {
  title: string;
  subtitle: string;
  contextBanner: string;
  poweredBy: readonly string[];
}

export function StepHeaderBanner(props: StepHeaderBannerProps) {
  return (
    <div className="space-y-3.5">
      <div className="flex flex-col justify-between gap-2.5 sm:flex-row sm:items-end">
        <div className="max-w-3xl">
          <h1 className="text-2xl font-bold tracking-[-0.035em] text-[#0A0A0A] sm:text-[28px]">
            {props.title}
          </h1>
          <p className="mt-1 text-sm leading-relaxed text-[#52525B]">{props.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {props.poweredBy.map((label) => (
            <span
              key={label}
              className="whitespace-nowrap rounded-full border border-neutral-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#52525B]"
            >
              Powered by {label}
            </span>
          ))}
        </div>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-[#FA5D19]/20 bg-[#FFF3ED] px-4 py-3 text-xs leading-relaxed text-[#0A0A0A] sm:text-[13px]">
        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#FA5D19]" />
        <p>{props.contextBanner}</p>
      </div>
    </div>
  );
}
