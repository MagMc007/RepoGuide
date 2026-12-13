"use client";

import { useEffect, useRef } from "react";
import { ThinkingEmoji } from "@/components/ui/thinking-emoji";
import { useAskQuestionMutation } from "@/features/chat/chat-api";
import {
  addAssistantMessage,
  addErrorMessage,
  addUserMessage,
  setDraft,
  setSending,
} from "@/features/chat/chat-slice";
import { addDiscoveredFiles } from "@/features/repository/repository-slice";
import { useAppDispatch, useAppSelector } from "@/store/store";
import { ChatHeader } from "./chat-header";
import { ChatInput } from "./chat-input";
import { ChatMessage } from "./chat-message";
import { SuggestedQuestions } from "./suggested-questions";

function getErrorMessage(err: unknown): string {
  if (
    typeof err === "object" &&
    err !== null &&
    "data" in err &&
    typeof (err as { data?: { detail?: unknown } }).data?.detail === "string"
  ) {
    return (err as { data: { detail: string } }).data.detail;
  }
  return "Something went wrong while reading the repo. Send your question again.";
}

export function ChatWindow() {
  const dispatch = useAppDispatch();
  const { fullName } = useAppSelector((state) => state.repository);
  const { messages, isSending } = useAppSelector((state) => state.chat);
  const [askQuestion] = useAskQuestionMutation();
  const feedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = feedRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages.length, isSending]);

  async function handleSend(rawQuestion: string) {
    const question = rawQuestion.trim();
    if (!question || isSending || !fullName) return;

    dispatch(addUserMessage(question));
    dispatch(setDraft(""));
    dispatch(setSending(true));

    try {
      const response = await askQuestion({
        repository: fullName,
        question,
      }).unwrap();

      dispatch(
        addAssistantMessage({
          content: response.answer,
          sources: response.sources,
        })
      );

      if (response.sources.length > 0) {
        dispatch(
          addDiscoveredFiles(
            response.sources.map((s) => ({ file: s.file, url: s.url }))
          )
        );
      }
    } catch (err) {
      dispatch(addErrorMessage(getErrorMessage(err)));
    } finally {
      dispatch(setSending(false));
    }
  }

  return (
    <section className="flex-1 min-h-0 flex flex-col">
      <ChatHeader />

      <div
        ref={feedRef}
        className="flex-1 overflow-y-auto px-4 sm:px-6 pt-6 pb-2"
      >
        <div className="max-w-[780px] mx-auto">
          {messages.length === 0 && !isSending && (
            <div className="text-center pt-5 pb-2">
              <ThinkingEmoji size="md" motion="idle" />
              <h1 className="text-[26px] sm:text-[30px] leading-[1.2] font-bold tracking-[-0.01em] mb-2.5 text-[#f2f5f8]">
                <span className="block text-[20px] font-semibold text-[#5d6877]">
                  Ready when you are
                </span>
                What do you want to know?
              </h1>
              <p className="text-[#8a96a5] text-[15px] leading-[1.55] mx-auto mb-6 max-w-[460px]">
                Ask about structure, setup, or how a feature works. Answers cite
                the files they came from.
              </p>
              <SuggestedQuestions onSelect={handleSend} />
            </div>
          )}

          <div>
            {messages.map((message) => (
              <ChatMessage key={message.id} message={message} />
            ))}

            {isSending && (
              <div className="flex gap-3 my-[18px]">
                <ThinkingEmoji size="sm" motion="busy" />
                <div className="flex-1 min-w-0">
                  <span className="rg-dots" aria-label="Generating answer">
                    <i />
                    <i />
                    <i />
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <ChatInput onSend={handleSend} />
    </section>
  );
}

