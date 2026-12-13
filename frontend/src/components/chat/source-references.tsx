"use client";

import { ExternalLink } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { SourceReference } from "@/features/chat/chat-types";

interface SourceReferencesProps {
  sources?: SourceReference[];
}

export function SourceReferences({ sources }: SourceReferencesProps) {
  if (!sources || sources.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-1.5 mt-3">
      {sources.map((source) => (
        <Tooltip key={`${source.id}-${source.file}`}>
          <TooltipTrigger
            render={
              <a
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-mono text-[11.5px] font-medium text-[#9cc7de] bg-[#1d9bd8]/10 border border-[#1d9bd8]/20 hover:border-[#1d9bd8]/50 px-2 py-1 rounded-lg transition-colors"
              />
            }
          >
            <span className="text-[#1d9bd8] font-semibold">[{source.id}]</span>
            <span>{source.file}</span>
            <ExternalLink className="size-3 opacity-70" />
          </TooltipTrigger>
          <TooltipContent>
            Relevance: {Math.round(source.score * 100)}%
          </TooltipContent>
        </Tooltip>
      ))}
    </div>
  );
}

