import { Info } from "lucide-react";

interface StepHeaderBannerProps {
  title: string;
  subtitle: string;
  contextBanner: string;
  poweredBy: readonly string[];
}

export function StepHeaderBanner(props: StepHeaderBannerProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
        <div className="max-w-3xl">
          <h1 className="text-2xl font-semibold tracking-[-0.03em] text-slate-950 sm:text-3xl">
            {props.title}
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
            {props.subtitle}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {props.poweredBy.map((label) => (
            <span
              key={label}
              className="whitespace-nowrap rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 shadow-2xs"
            >
              Powered by {label}
            </span>
          ))}
        </div>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-blue-200/80 bg-[#EFF6FF] px-4 py-3 text-sm text-slate-800">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
        <p className="leading-relaxed">{props.contextBanner}</p>
      </div>
    </div>
  );
}
