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
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{props.title}</h1>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">{props.description}</p>
        </div>
        <div className="shrink-0">{props.primaryAction}</div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <div className="space-y-5 lg:col-span-7">{props.children}</div>
        <div className="lg:sticky lg:top-20 lg:col-span-5">{props.inspector}</div>
      </div>
    </div>
  );
}
