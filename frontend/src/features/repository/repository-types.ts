export type RepositoryView = "connect" | "indexing" | "chat";

export interface IngestRequest {
  url: string;
}

export interface IngestResponse {
  repository: string;
  status: string;
  files_processed: number;
  issues_processed: number;
  chunks_created: number;
}

export interface DeleteRepositoryResponse {
  repository: string;
  status: string;
}

export interface HealthResponse {
  status: string;
  service: string;
}

export interface RepositoryStats {
  filesProcessed: number;
  issuesProcessed: number;
  chunksCreated: number;
}

export interface DiscoveredFile {
  file: string;
  url: string;
}

export interface RepositoryState {
  view: RepositoryView;
  urlInput: string;
  owner: string | null;
  name: string | null;
  fullName: string | null;
  stats: RepositoryStats | null;
  indexedFiles: DiscoveredFile[];
  error: string | null;
}

