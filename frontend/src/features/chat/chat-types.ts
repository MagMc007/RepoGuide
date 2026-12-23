export interface SourceReference {
  id: number;
  file: string;
  url: string;
  score: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: SourceReference[];
  isError?: boolean;
  createdAt: number;
}

export interface ChatRequest {
  repository: string;
  question: string;
}

export interface AnswerResponse {
  answer: string;
  sources: SourceReference[];
}

export interface ChatState {
  messages: ChatMessage[];
  isSending: boolean;
  draft: string;
}

export type ChatStreamEvent =
  | { type: "sources"; data: SourceReference[] }
  | { type: "chunk"; data: string }
  | { type: "error"; data: string };

