import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type {
  DeleteRepositoryResponse,
  HealthResponse,
  IngestRequest,
  IngestResponse,
} from "./repository-types";

const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "/api";

export const repositoryApi = createApi({
  reducerPath: "repositoryApi",
  baseQuery: fetchBaseQuery({ baseUrl }),
  tagTypes: ["Repository"],
  endpoints: (builder) => ({
    checkHealth: builder.query<HealthResponse, void>({
      query: () => "/health",
    }),
    ingestRepository: builder.mutation<IngestResponse, IngestRequest>({
      query: (body) => ({
        url: "/repositories/ingest",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Repository"],
    }),
    deleteRepository: builder.mutation<
      DeleteRepositoryResponse,
      { owner: string; name: string }
    >({
      query: ({ owner, name }) => ({
        url: `/repositories/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Repository"],
    }),
  }),
});

export const {
  useCheckHealthQuery,
  useIngestRepositoryMutation,
  useDeleteRepositoryMutation,
} = repositoryApi;

