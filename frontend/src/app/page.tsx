"use client";

import { ChatWindow } from "@/components/chat/chat-window";
import { Sidebar } from "@/components/layout/sidebar";
import { IndexingScreen } from "@/components/repository/indexing-screen";
import { RepositoryInput } from "@/components/repository/repository-input";
import { useAppSelector } from "@/store/store";

export default function HomePage() {
  const { view } = useAppSelector((state) => state.repository);

  return (
    <div className="rg-shell">
      <Sidebar />

      <main className="flex-1 min-w-0 flex flex-col relative">
        {view === "connect" && <RepositoryInput />}
        {view === "indexing" && <IndexingScreen />}
        {view === "chat" && <ChatWindow />}
      </main>
    </div>
  );
}
