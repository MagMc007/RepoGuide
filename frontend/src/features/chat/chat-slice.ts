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
  },
});

export const {
  addUserMessage,
  addAssistantMessage,
  addErrorMessage,
  setSending,
  setDraft,
  clearChat,
} = chatSlice.actions;

export default chatSlice.reducer;

