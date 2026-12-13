"use client";

import type { ReactNode } from "react";

interface ModuleWorkspaceLayoutProps {
  title: string;
  description: string;
  primaryAction: ReactNode;
  inspector: ReactNode;
  children: ReactNode;
}

export function ModuleWorkspaceLayout(props: ModuleWorkspaceLayoutProps) {
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 border-b border-slate-900/[0.08] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-semibold tracking-[-0.03em] text-slate-950">
            {props.title}
          </h1>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">{props.description}</p>
        </div>
        <div className="shrink-0">{props.primaryAction}</div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12 xl:items-start">
        <div className="min-w-0 space-y-5 xl:col-span-7">{props.children}</div>
        <div className="min-w-0 xl:sticky xl:top-20 xl:col-span-5">{props.inspector}</div>
      </div>
    </div>
  );
}
