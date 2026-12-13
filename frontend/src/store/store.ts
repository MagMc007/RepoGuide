import { configureStore } from "@reduxjs/toolkit";
import {
  useDispatch,
  useSelector,
  type TypedUseSelectorHook,
} from "react-redux";
import { chatApi } from "@/features/chat/chat-api";
import chatReducer from "@/features/chat/chat-slice";
import { repositoryApi } from "@/features/repository/repository-api";
import repositoryReducer from "@/features/repository/repository-slice";

export const store = configureStore({
  reducer: {
    repository: repositoryReducer,
    chat: chatReducer,
    [repositoryApi.reducerPath]: repositoryApi.reducer,
    [chatApi.reducerPath]: chatApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(
      repositoryApi.middleware,
      chatApi.middleware
    ),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const useAppDispatch: () => AppDispatch = useDispatch;
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;

