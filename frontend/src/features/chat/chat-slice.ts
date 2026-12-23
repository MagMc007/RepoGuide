import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { ChatMessage, ChatState, SourceReference } from "./chat-types";

const initialState: ChatState = {
  messages: [],
  isSending: false,
  draft: "",
};

function createMessageId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

const chatSlice = createSlice({
  name: "chat",
  initialState,
  reducers: {
    addUserMessage(state, action: PayloadAction<string>) {
      const msg: ChatMessage = {
        id: createMessageId(),
        role: "user",
        content: action.payload,
        createdAt: Date.now(),
      };
      state.messages.push(msg);
    },
    addAssistantMessage(
      state,
      action: PayloadAction<{ content: string; sources?: SourceReference[] }>
    ) {
      const msg: ChatMessage = {
        id: createMessageId(),
        role: "assistant",
        content: action.payload.content,
        sources: action.payload.sources,
        createdAt: Date.now(),
      };
      state.messages.push(msg);
    },
    startAssistantMessage(state, action: PayloadAction<{ id: string }>) {
      const msg: ChatMessage = {
        id: action.payload.id,
        role: "assistant",
        content: "",
        createdAt: Date.now(),
      };
      state.messages.push(msg);
    },
    appendAssistantChunk(
      state,
      action: PayloadAction<{ id: string; chunk: string }>
    ) {
      const msg = state.messages.find((m) => m.id === action.payload.id);
      if (msg) {
        msg.content += action.payload.chunk;
      }
    },
    setAssistantSources(
      state,
      action: PayloadAction<{ id: string; sources: SourceReference[] }>
    ) {
      const msg = state.messages.find((m) => m.id === action.payload.id);
      if (msg) {
        msg.sources = action.payload.sources;
      }
    },
    failAssistantMessage(
      state,
      action: PayloadAction<{ id: string; error: string }>
    ) {
      const msg = state.messages.find((m) => m.id === action.payload.id);
      if (msg) {
        msg.content = action.payload.error;
        msg.isError = true;
      }
    },
    addErrorMessage(state, action: PayloadAction<string>) {
      const msg: ChatMessage = {
        id: createMessageId(),
        role: "assistant",
        content: action.payload,
        isError: true,
        createdAt: Date.now(),
      };
      state.messages.push(msg);
    },
    setSending(state, action: PayloadAction<boolean>) {
      state.isSending = action.payload;
    },
    setDraft(state, action: PayloadAction<string>) {
      state.draft = action.payload;
    },
    clearChat(state) {
      state.messages = [];
      state.isSending = false;
      state.draft = "";
    },
    hydrateChat(_state, action: PayloadAction<ChatState>) {
      return {
        ...initialState,
        ...action.payload,
        isSending: false,
      };
    },
  },
});

export const {
  addUserMessage,
  addAssistantMessage,
  startAssistantMessage,
  appendAssistantChunk,
  setAssistantSources,
  failAssistantMessage,
  addErrorMessage,
  setSending,
  setDraft,
  clearChat,
  hydrateChat,
} = chatSlice.actions;

export default chatSlice.reducer;

