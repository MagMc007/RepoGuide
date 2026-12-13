"use client";

import { useMemo, useRef, useState, type ComponentPropsWithoutRef } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ThinkingEmoji } from "@/components/ui/thinking-emoji";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type {
  ChatMessage as ChatMessageType,
  SourceReference,
} from "@/features/chat/chat-types";
import { SourceReferences } from "./source-references";

const CITE_PREFIX = "#rg-cite-";

function linkifyCitations(
  markdown: string,
  sourceMap: Map<number, SourceReference>
): string {
  if (sourceMap.size === 0) return markdown;

  // Preserve fenced code blocks and inline code spans untouched
  const segments = markdown.split(/(```[\s\S]*?```|`[^`]+`)/g);

  return segments
    .map((segment, index) => {
      if (index % 2 === 1) return segment;

      return segment.replace(
        /\[(\d+(?:\s*,\s*\d+)*)\](?!\()/g,
        (full, idsText: string) => {
          const ids = idsText
            .split(",")
            .map((part) => Number(part.trim()))
            .filter((id) => !Number.isNaN(id));

          if (!ids.some((id) => sourceMap.has(id))) {
            return full;
          }

          return ids
            .map((id) =>
              sourceMap.has(id) ? `[[${id}]](${CITE_PREFIX}${id})` : `[${id}]`
            )
            .join(" ");
        }
      );
    })
    .join("");
}

function CodeBlock({ children, ...props }: ComponentPropsWithoutRef<"pre">) {
  const preRef = useRef<HTMLPreElement>(null);
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const codeEl = preRef.current?.querySelector("code");
    const text = codeEl?.innerText ?? preRef.current?.innerText ?? "";
    if (!text) return;

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard API unavailable
    }
  }

  return (
    <pre ref={preRef} {...props}>
      <button
        type="button"
        onClick={handleCopy}
        className="absolute top-2 right-2 text-[11px] px-2.5 py-0.5 rounded-lg border border-white/8 bg-[#0b0f15] text-[#8a96a5] hover:text-[#f2f5f8] transition-colors cursor-pointer"
      >
        {copied ? "Copied" : "Copy"}
      </button>
      {children}
    </pre>
  );
}

interface ChatMessageProps {
  message: ChatMessageType;
}

export function ChatMessage({ message }: ChatMessageProps) {
  const sourceMap = useMemo(() => {
    const map = new Map<number, SourceReference>();
    for (const source of message.sources ?? []) {
      map.set(source.id, source);
    }
    return map;
  }, [message.sources]);

  const processedContent = useMemo(
    () => linkifyCitations(message.content, sourceMap),
    [message.content, sourceMap]
  );

  if (message.role === "user") {
    return (
      <div className="flex justify-end my-[18px]">
        <div className="bg-[#0e6e9c] rounded-[18px_18px_4px_18px] px-[15px] py-2.5 max-w-[80%] text-sm leading-[1.55] whitespace-pre-wrap text-[#f2f5f8]">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-3 my-[18px]">
      <ThinkingEmoji size="sm" motion="none" />
      <div className="flex-1 min-w-0">
        {message.isError ? (
          <p className="text-sm text-[#ff8f8f]">{message.content}</p>
        ) : (
          <div className="md">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                pre: CodeBlock,
                a: ({ href, children, ...props }) => {
                  if (href?.startsWith(CITE_PREFIX)) {
                    const id = Number(href.slice(CITE_PREFIX.length));
                    const source = sourceMap.get(id);
                    if (source?.url) {
                      return (
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <a
                                href={source.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center px-1.5 py-0.5 mx-0.5 rounded-md font-mono text-[11px] font-medium !text-[#9cc7de] bg-[#1d9bd8]/15 border border-[#1d9bd8]/30 hover:border-[#1d9bd8]/70 hover:bg-[#1d9bd8]/25 !no-underline align-baseline transition-colors"
                              />
                            }
                          >
                            {children}
                          </TooltipTrigger>
                          <TooltipContent>
                            {source.file} · {Math.round(source.score * 100)}%
                          </TooltipContent>
                        </Tooltip>
                      );
                    }
                  }

                  return (
                    <a
                      href={href}
                      {...props}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {children}
                    </a>
                  );
                },
              }}
            >
              {processedContent}
            </ReactMarkdown>
          </div>
        )}
        <SourceReferences sources={message.sources} />
      </div>
    </div>
  );
}
