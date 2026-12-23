import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type {
  DiscoveredFile,
  IngestResponse,
  RepositoryState,
  RepositoryView,
} from "./repository-types";

const initialState: RepositoryState = {
  view: "connect",
  urlInput: "",
  owner: null,
  name: null,
  fullName: null,
  stats: null,
  indexedFiles: [],
  error: null,
};

const repositorySlice = createSlice({
  name: "repository",
  initialState,
  reducers: {
    setView(state, action: PayloadAction<RepositoryView>) {
      state.view = action.payload;
    },
    setUrlInput(state, action: PayloadAction<string>) {
      state.urlInput = action.payload;
    },
    startIndexing(
      state,
      action: PayloadAction<{ owner: string; name: string }>
    ) {
      const { owner, name } = action.payload;
      state.owner = owner;
      state.name = name;
      state.fullName = `${owner}/${name}`;
      state.stats = null;
      state.indexedFiles = [];
      state.error = null;
      state.view = "indexing";
    },
    completeIndexing(state, action: PayloadAction<IngestResponse>) {
      const { repository, files_processed, issues_processed, chunks_created } =
        action.payload;
      state.fullName = repository;
      const parts = repository.split("/");
      if (parts.length === 2) {
        state.owner = parts[0];
        state.name = parts[1];
      }
      state.stats = {
        filesProcessed: files_processed,
        issuesProcessed: issues_processed,
        chunksCreated: chunks_created,
      };
      state.error = null;
      state.view = "chat";
    },
    failIndexing(state, action: PayloadAction<string>) {
      state.error = action.payload;
      state.view = "connect";
    },
    addDiscoveredFiles(state, action: PayloadAction<DiscoveredFile[]>) {
      const seen = new Set(state.indexedFiles.map((item) => item.file));
      for (const item of action.payload) {
        if (!seen.has(item.file)) {
          seen.add(item.file);
          state.indexedFiles.push(item);
        }
      }
    },
    resetRepository() {
      return initialState;
    },
    hydrateRepository(_state, action: PayloadAction<RepositoryState>) {
      const saved = action.payload;
      return {
        ...initialState,
        ...saved,
        view: saved.view === "indexing" ? "connect" : saved.view,
        error: null,
      };
    },
  },
});

export const {
  setView,
  setUrlInput,
  startIndexing,
  completeIndexing,
  failIndexing,
  addDiscoveredFiles,
  resetRepository,
  hydrateRepository,
} = repositorySlice.actions;

export default repositorySlice.reducer;

