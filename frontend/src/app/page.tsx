"use client";

import { Sidebar } from "@/components/layout/sidebar";
import { IndexingScreen } from "@/components/repository/indexing-screen";
import { RepositoryInput } from "@/components/repository/repository-input";
import { useAppSelector } from "@/store/store";

export default function HomePage() {
  const { view, fullName } = useAppSelector((state) => state.repository);

  return (
    <div className="rg-shell">
      <Sidebar />

      <main className="flex-1 min-w-0 flex flex-col relative">
        {view === "connect" && <RepositoryInput />}

        {view === "indexing" && <IndexingScreen />}

        {view === "chat" && (
          <section className="flex-1 min-h-0 flex flex-col overflow-y-auto">
            <div className="m-auto w-full max-w-[560px] p-6 text-center">
              <div className="orb orb-mid" />
              <h1 className="text-[26px] leading-[1.2] font-bold tracking-[-0.01em] mb-2.5">
                {fullName}
              </h1>
              <p className="text-[#8a96a5] text-sm leading-[1.55] mx-auto max-w-[420px]">
                Chat window will be mounted here in Step 7.
              </p>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
