"use client";

import { MessageSquare, Plus } from "lucide-react";
import { brandFont } from "@/lib/brand-font";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { clearChat } from "@/features/chat/chat-slice";
import { useDeleteRepositoryMutation } from "@/features/repository/repository-api";
import {
  resetRepository,
  setView,
} from "@/features/repository/repository-slice";
import { cn } from "@/lib/utils";
import { useAppDispatch, useAppSelector } from "@/store/store";

export function Sidebar() {
  const dispatch = useAppDispatch();
  const { view, owner, name, fullName } = useAppSelector(
    (state) => state.repository
  );
  const { isSending } = useAppSelector((state) => state.chat);
  const [deleteRepository, { isLoading: isDeleting }] =
    useDeleteRepositoryMutation();

  const hasRepo = Boolean(fullName && owner && name);
  const isIndexing = view === "indexing";

  function handleChatClick() {
    if (hasRepo) {
      dispatch(setView("chat"));
    } else if (!isIndexing) {
      dispatch(setView("connect"));
    }
  }

  async function handleNewRepoClick() {
    if (isIndexing || isSending || isDeleting) return;

    if (owner && name) {
      try {
        await deleteRepository({ owner, name }).unwrap();
      } catch {
        // Still allow switching repositories if deletion fails or repo is already gone
      }
    }

    dispatch(clearChat());
    dispatch(resetRepository());
  }

  const baseButtonClass =
    "size-[38px] rounded-full border border-white/8 bg-[#0a0d12] grid place-items-center text-[#8a96a5] transition-colors hover:text-[#f2f5f8] hover:border-white/20 disabled:opacity-40 disabled:pointer-events-none cursor-pointer";
  const activeButtonClass =
    "bg-[#1d9bd8] border-[#1d9bd8] text-white hover:text-white hover:border-[#1d9bd8]";

  return (
    <nav
      aria-label="Main"
      className="w-[56px] sm:w-[84px] flex-none flex flex-col items-center py-4 sm:py-6 gap-3.5 border-r border-white/8"
    >
      <div
        className={`${brandFont.className} text-[17px] leading-none mb-2 select-none whitespace-nowrap`}
        aria-label="RepoGuide"
      >
        <span className="text-white">R</span>
        <span className="text-[#1a7bf0]">G</span>
      </div>

      <Tooltip>
        <TooltipTrigger
          type="button"
          aria-label="Chat"
          onClick={handleChatClick}
          className={cn(
            baseButtonClass,
            (view === "chat" || view === "connect") && activeButtonClass
          )}
        >
          <MessageSquare className="size-[17px]" strokeWidth={1.8} />
        </TooltipTrigger>
        <TooltipContent side="right">Chat</TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger
          type="button"
          aria-label="Change repository"
          disabled={isIndexing || isSending || isDeleting}
          onClick={handleNewRepoClick}
          className={baseButtonClass}
        >
          <Plus className="size-[17px]" strokeWidth={1.8} />
        </TooltipTrigger>
        <TooltipContent side="right">Change repository</TooltipContent>
      </Tooltip>
    </nav>
  );
}
