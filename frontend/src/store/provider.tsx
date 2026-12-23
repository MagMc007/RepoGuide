"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Provider } from "react-redux";
import { hydrateChat } from "@/features/chat/chat-slice";
import type { ChatState } from "@/features/chat/chat-types";
import { hydrateRepository } from "@/features/repository/repository-slice";
import type { RepositoryState } from "@/features/repository/repository-types";
import { store } from "./store";

const STORAGE_KEY = "repoguide_state";

interface PersistedState {
  repository?: RepositoryState;
  chat?: ChatState;
}

interface StoreProviderProps {
  children: ReactNode;
}

export function StoreProvider({ children }: StoreProviderProps) {
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PersistedState;
        if (parsed.repository) {
          store.dispatch(hydrateRepository(parsed.repository));
        }
        if (parsed.chat) {
          store.dispatch(hydrateChat(parsed.chat));
        }
      }
    } catch {
      // Ignore corrupted or unavailable storage
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHydrated(true);

    const unsubscribe = store.subscribe(() => {
      const state = store.getState();
      if (state.chat.isSending) return;

      try {
        const toSave: PersistedState = {
          repository: state.repository,
          chat: state.chat,
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
      } catch {
        // Ignore storage quota or availability errors
      }
    });

    return unsubscribe;
  }, []);

  return <Provider store={store}>{hydrated ? children : null}</Provider>;
}

