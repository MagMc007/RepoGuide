"use client";

import { useEffect, useRef, type KeyboardEvent } from "react";
import { ArrowUp } from "lucide-react";
import { setDraft } from "@/features/chat/chat-slice";
import { useAppDispatch, useAppSelector } from "@/store/store";

interface ChatInputProps {
  onSend: (question: string) => void;
}

export function ChatInput({ onSend }: ChatInputProps) {
  const dispatch = useAppDispatch();
  const { draft, isSending } = useAppSelector((state) => state.chat);
  const { fullName } = useAppSelector((state) => state.repository);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [draft]);

  function submitCurrentDraft() {
    const trimmed = draft.trim();
    if (!trimmed || isSending) return;
    onSend(trimmed);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submitCurrentDraft();
    }
  }

  function handleAskAboutFile() {
    dispatch(setDraft("Explain what `README.md` covers: "));
    textareaRef.current?.focus();
  }

  return (
    <div className="px-4 sm:px-6 pt-2 pb-5">
      <div className="max-w-[780px] mx-auto">
        <div className="rg-box">
          <div className="text-xs text-[#bcd9e8] px-3 pt-[7px] pb-[9px] flex items-center gap-2 text-left">
            Chatting with {fullName || "repository"}
          </div>

          <div className="rg-box-inner">
            <textarea
              ref={textareaRef}
              rows={1}
              value={draft}
              onChange={(e) => dispatch(setDraft(e.target.value))}
              onKeyDown={handleKeyDown}
              placeholder="Ask this repo anything..."
              aria-label="Message"
              className="w-full bg-transparent border-0 outline-none text-[#f2f5f8] text-sm resize-none placeholder:text-[#5d6877]"
            />

            <div className="flex items-center gap-2 mt-2.5">
              <button
                type="button"
                onClick={handleAskAboutFile}
                className="border border-white/8 bg-[#0b0f15] rounded-full px-3 py-1.5 text-xs text-[#8a96a5] hover:text-[#f2f5f8] transition-colors cursor-pointer"
              >
                Ask about a file
              </button>

              <button
                type="button"
                onClick={submitCurrentDraft}
                disabled={isSending || !draft.trim()}
                aria-label="Send"
                className="ml-auto size-[34px] rounded-full border-0 bg-[#1d9bd8] text-white grid place-items-center disabled:opacity-40 disabled:cursor-default cursor-pointer transition-opacity"
              >
                <ArrowUp className="size-4" strokeWidth={2.2} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

