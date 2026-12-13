import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { AnswerResponse, ChatRequest } from "./chat-types";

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

