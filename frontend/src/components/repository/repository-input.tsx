"use client";

import { useRef, useState, type FormEvent } from "react";
import { ArrowUp } from "lucide-react";
import { ThinkingEmoji } from "@/components/ui/thinking-emoji";
import { brandFont } from "@/lib/brand-font";
import { useIngestRepositoryMutation } from "@/features/repository/repository-api";
import {
  completeIndexing,
  failIndexing,
  setUrlInput,
  startIndexing,
} from "@/features/repository/repository-slice";
import { useAppDispatch, useAppSelector } from "@/store/store";

const EXAMPLE_REPOS = [
  { label: "Try fastapi", url: "https://github.com/tiangolo/fastapi" },
  { label: "Try flask", url: "https://github.com/pallets/flask" },
];

function parseGitHubUrl(raw: string): {
  owner: string;
  name: string;
  normalizedUrl: string;
} | null {
  const match = raw
    .trim()
    .match(
      /^(?:https?:\/\/)?(?:www\.)?github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/i
    );
  if (!match) return null;
  const [, owner, name] = match;
  return {
    owner,
    name,
    normalizedUrl: `https://github.com/${owner}/${name}`,
  };
}

function getErrorMessage(err: unknown): string {
  if (
    typeof err === "object" &&
    err !== null &&
    "data" in err &&
    typeof (err as { data?: { detail?: unknown } }).data?.detail === "string"
  ) {
    return (err as { data: { detail: string } }).data.detail;
  }
  return "Couldn't read that repository. Check the link is public and try again.";
}

export function RepositoryInput() {
  const dispatch = useAppDispatch();
  const { urlInput, error: reduxError } = useAppSelector(
    (state) => state.repository
  );
  const [localError, setLocalError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [ingestRepository, { isLoading }] = useIngestRepositoryMutation({
    fixedCacheKey: "ingest-repo",
  });

  const displayError = localError || reduxError;

  function handleSelectExample(url: string) {
    setLocalError(null);
    dispatch(setUrlInput(url));
    inputRef.current?.focus();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isLoading) return;

    const parsed = parseGitHubUrl(urlInput);
    if (!parsed) {
      setLocalError("Enter a GitHub link like https://github.com/owner/repo");
      return;
    }

    setLocalError(null);
    dispatch(setUrlInput(parsed.normalizedUrl));
    dispatch(startIndexing({ owner: parsed.owner, name: parsed.name }));

    try {
      const response = await ingestRepository({
        url: parsed.normalizedUrl,
      }).unwrap();

      await new Promise((resolve) => setTimeout(resolve, 350));
      dispatch(completeIndexing(response));
    } catch (err) {
      dispatch(failIndexing(getErrorMessage(err)));
    }
  }

  return (
    <section className="flex-1 min-h-0 flex flex-col overflow-y-auto">
      <div className="m-auto w-full max-w-[660px] p-6 sm:p-8 text-center">
        <ThinkingEmoji size="lg" motion="idle" />

        <div
          className={`${brandFont.className} mb-2 text-[40px] sm:text-[52px] leading-none tracking-[-0.01em] select-none`}
          style={{ textShadow: "0 2px 8px rgba(0, 0, 0, 0.45)" }}
          aria-label="RepoGuide"
        >
          <span className="text-white">Repo</span>
          <span className="text-[#1a7bf0] italic">Guide</span>
        </div>

        <h1 className="text-[26px] sm:text-[34px] leading-[1.2] font-bold tracking-[-0.015em] mb-3 text-[#f2f5f8]">
          Which repo do you want to explore?
        </h1>
        <p className="text-[#8a96a5] text-[15px] leading-[1.55] mx-auto mb-7 max-w-[480px]">
          Paste a public GitHub repository URL. RepoGuide reads its files so you can
          ask questions about the Repository.
        </p>

        <form className="rg-box" onSubmit={handleSubmit}>
          <div className="text-xs text-[#bcd9e8] px-3 pt-[7px] pb-[9px] flex items-center gap-2 text-left">
            Repository URL
          </div>

          <div className="rg-box-inner">
            <input
              ref={inputRef}
              type="text"
              value={urlInput}
              onChange={(e) => {
                setLocalError(null);
                dispatch(setUrlInput(e.target.value));
              }}
              placeholder="https://github.com/owner/repo"
              autoComplete="off"
              spellCheck={false}
              aria-label="GitHub repository URL"
              className="w-full bg-transparent border-0 outline-none text-[#f2f5f8] text-sm placeholder:text-[#5d6877]"
            />

            <div className="flex items-center gap-2 mt-2.5">
              {EXAMPLE_REPOS.map((repo) => (
                <button
                  key={repo.url}
                  type="button"
                  onClick={() => handleSelectExample(repo.url)}
                  className="border border-white/8 bg-[#0b0f15] rounded-full px-3 py-1.5 text-xs text-[#8a96a5] hover:text-[#f2f5f8] transition-colors cursor-pointer"
                >
                  {repo.label}
                </button>
              ))}

              <button
                type="submit"
                disabled={isLoading || !urlInput.trim()}
                aria-label="Connect repository"
                className="ml-auto size-[34px] rounded-full border-0 bg-[#1d9bd8] text-white grid place-items-center disabled:opacity-40 disabled:cursor-default cursor-pointer transition-opacity"
              >
                <ArrowUp className="size-4" strokeWidth={2.2} />
              </button>
            </div>
          </div>

          {displayError && (
            <div
              role="alert"
              className="text-[#ff8f8f] text-[12.5px] text-left px-3 pt-2 pb-0.5"
            >
              {displayError}
            </div>
          )}
        </form>
      </div>
    </section>
  );
}

