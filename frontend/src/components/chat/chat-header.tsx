"use client";

import { useAppSelector } from "@/store/store";

export function ChatHeader() {
  const { fullName, stats } = useAppSelector((state) => state.repository);

  return (
    <header className="flex items-center gap-2.5 px-4 sm:px-6 py-4 border-b border-white/8 text-[13px]">
      <span className="size-2 rounded-full bg-[#2de0b5] shadow-[0_0_8px_#2de0b5] flex-none" />
      <b className="font-semibold text-[#f2f5f8] truncate">
        {fullName || "owner/repo"}
      </b>
      {stats && (
        <span className="text-[#8a96a5] truncate">
          {stats.filesProcessed} files · {stats.chunksCreated} chunks ·{" "}
          {stats.issuesProcessed} issues
        </span>
      )}
    </header>
  );
}

