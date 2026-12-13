"use client";

import { useRef, useState, type ComponentPropsWithoutRef } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { ChatMessage as ChatMessageType } from "@/features/chat/chat-types";
import { SourceReferences } from "./source-references";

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
      <div className="orb orb-sm" />
      <div className="flex-1 min-w-0">
        {message.isError ? (
          <p className="text-sm text-[#ff8f8f]">{message.content}</p>
        ) : (
          <div className="md">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                pre: CodeBlock,
                a: ({ children, ...props }) => (
                  <a {...props} target="_blank" rel="noopener noreferrer">
                    {children}
                  </a>
                ),
              }}
            >
              {message.content}
            </ReactMarkdown>
          </div>
        )}
        <SourceReferences sources={message.sources} />
      </div>
    </div>
  );
}

