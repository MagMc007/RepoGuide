import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type {
  AnswerResponse,
  ChatRequest,
  ChatStreamEvent,
  SourceReference,
} from "./chat-types";

const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "/api";

export const chatApi = createApi({
  reducerPath: "chatApi",
  baseQuery: fetchBaseQuery({ baseUrl }),
  endpoints: (builder) => ({
    askQuestion: builder.mutation<AnswerResponse, ChatRequest>({
      query: (body) => ({
        url: "/chat",
        method: "POST",
        body,
      }),
    }),
  }),
});

export const { useAskQuestionMutation } = chatApi;

export interface StreamChatOptions {
  payload: ChatRequest;
  onChunk: (chunk: string) => void;
  onSources?: (sources: SourceReference[]) => void;
  signal?: AbortSignal;
}

async function extractErrorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { detail?: unknown };
    if (typeof body?.detail === "string" && body.detail.trim()) {
      return body.detail;
    }
  } catch {
    // Response body is not JSON
  }
  return `Request failed with status ${response.status}`;
}

function handleStreamLine(
  line: string,
  onChunk: (chunk: string) => void,
  onSources?: (sources: SourceReference[]) => void
) {
  const trimmed = line.trim();
  if (!trimmed) return;

  const event = JSON.parse(trimmed) as ChatStreamEvent;
  if (event.type === "chunk") {
    onChunk(event.data);
  } else if (event.type === "sources") {
    onSources?.(event.data);
  } else if (event.type === "error") {
    throw new Error(event.data);
  }
}

export async function streamChat({
  payload,
  onChunk,
  onSources,
  signal,
}: StreamChatOptions): Promise<void> {
  const response = await fetch(`${baseUrl}/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    signal,
  });

  if (!response.ok) {
    throw new Error(await extractErrorMessage(response));
  }

  if (!response.body) {
    throw new Error("Streaming is not supported in this browser.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        handleStreamLine(line, onChunk, onSources);
      }
    }

    buffer += decoder.decode();
    if (buffer.trim()) {
      handleStreamLine(buffer, onChunk, onSources);
    }
  } finally {
    reader.releaseLock();
  }
}

