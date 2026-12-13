"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export type StepStatus = "pending" | "active" | "done";

export interface IndexingStepItem {
  label: string;
  detail?: string;
  status: StepStatus;
}

interface IndexingStepsProps {
  steps: IndexingStepItem[];
}

export function IndexingSteps({ steps }: IndexingStepsProps) {
  return (
    <ul className="mt-[22px] p-0 list-none text-left grid gap-2.5">
      {steps.map((step) => (
        <li
          key={step.label}
          className={cn(
            "flex items-center gap-3 text-sm px-3.5 py-3 rounded-[14px] border border-white/8 bg-[#0a0e14]/60 transition-colors",
            step.status === "pending" && "text-[#5d6877]",
            step.status === "active" && "text-[#f2f5f8] border-[#1d9bd8]/40",
            step.status === "done" && "text-[#8a96a5]"
          )}
        >
          {step.status === "pending" && (
            <span className="size-[18px] rounded-full border-2 border-[#5d6877] flex-none" />
          )}

          {step.status === "active" && (
            <span className="size-[18px] rounded-full border-2 border-[#1d9bd8] border-t-transparent animate-spin flex-none" />
          )}

          {step.status === "done" && (
            <span className="size-[18px] rounded-full bg-[#1d9bd8] border-2 border-[#1d9bd8] grid place-items-center flex-none">
              <Check className="size-3 text-white" strokeWidth={3} />
            </span>
          )}

          <span>{step.label}</span>

          {step.detail && (
            <small className="ml-auto text-xs text-[#5d6877] tabular-nums">
              {step.detail}
            </small>
          )}
        </li>
      ))}
    </ul>
  );
}

