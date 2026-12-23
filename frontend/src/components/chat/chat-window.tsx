"use client";

import { useEffect, useRef } from "react";
import { ThinkingEmoji } from "@/components/ui/thinking-emoji";
import { streamChat } from "@/features/chat/chat-api";
import {
  addUserMessage,
  appendAssistantChunk,
  failAssistantMessage,
  setAssistantSources,
  setDraft,
  setSending,
  startAssistantMessage,
} from "@/features/chat/chat-slice";
import { addDiscoveredFiles } from "@/features/repository/repository-slice";
import { useAppDispatch, useAppSelector } from "@/store/store";
import { ChatHeader } from "./chat-header";
import { ChatInput } from "./chat-input";
import { ChatMessage } from "./chat-message";
import { SuggestedQuestions } from "./suggested-questions";

function createAssistantMessageId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function getErrorMessage(err: unknown): string {
  if (err instanceof Error && err.message.trim()) {
    return err.message;
  }
  return "Something went wrong while reading the repo. Send your question again.";
}

export function ChatWindow() {
  const dispatch = useAppDispatch();
  const { fullName } = useAppSelector((state) => state.repository);
  const { messages, isSending } = useAppSelector((state) => state.chat);
  const feedRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [fullName]);

  useEffect(() => {
    const el = feedRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages, isSending]);

  async function handleSend(rawQuestion: string) {
    const question = rawQuestion.trim();
    if (!question || isSending || !fullName) return;

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const assistantId = createAssistantMessageId();

    dispatch(addUserMessage(question));
    dispatch(setDraft(""));
    dispatch(setSending(true));
    dispatch(startAssistantMessage({ id: assistantId }));

    try {
      await streamChat({
        payload: {
          repository: fullName,
          question,
        },
        signal: controller.signal,
        onSources: (sources) => {
          dispatch(setAssistantSources({ id: assistantId, sources }));
          if (sources.length > 0) {
            dispatch(
              addDiscoveredFiles(
                sources.map((s) => ({ file: s.file, url: s.url }))
              )
            );
          }
        },
        onChunk: (chunk) => {
          dispatch(appendAssistantChunk({ id: assistantId, chunk }));
        },
      });
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }
      dispatch(
        failAssistantMessage({
          id: assistantId,
          error: getErrorMessage(err),
        })
      );
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      dispatch(setSending(false));
    }
  }

  const lastMessage = messages[messages.length - 1];
  const showPendingDots =
    isSending &&
    (!lastMessage ||
      lastMessage.role !== "assistant" ||
      (!lastMessage.isError && lastMessage.content.length === 0));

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
            {messages.map((message) => {
              if (
                isSending &&
                message.role === "assistant" &&
                !message.isError &&
                message.content.length === 0
              ) {
                return null;
              }
              return <ChatMessage key={message.id} message={message} />;
            })}

            {showPendingDots && (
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

