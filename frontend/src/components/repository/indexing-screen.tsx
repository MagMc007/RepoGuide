"use client";

import { useEffect, useState } from "react";
import { ThinkingEmoji } from "@/components/ui/thinking-emoji";
import { useIngestRepositoryMutation } from "@/features/repository/repository-api";
import { useAppSelector } from "@/store/store";
import { IndexingSteps, type IndexingStepItem } from "./indexing-steps";

const STEP_LABELS = [
  "Fetching files from GitHub",
  "Splitting documents into chunks",
  "Creating embeddings",
  "Building the search index",
];

export function IndexingScreen() {
  const { fullName } = useAppSelector((state) => state.repository);
  const [, { isSuccess, data }] = useIngestRepositoryMutation({
    fixedCacheKey: "ingest-repo",
  });
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (isSuccess) return;

    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev < STEP_LABELS.length - 1 ? prev + 1 : prev));
    }, 1400);

    return () => clearInterval(timer);
  }, [isSuccess]);

  const steps: IndexingStepItem[] = STEP_LABELS.map((label, index) => {
    if (isSuccess && data) {
      const details = [
        `${data.files_processed} files`,
        `${data.chunks_created} chunks`,
        `${data.issues_processed} issues`,
        "ready",
      ];
      return {
        label,
        detail: details[index],
        status: "done",
      };
    }

    return {
      label,
      status:
        index < activeIndex
          ? "done"
          : index === activeIndex
            ? "active"
            : "pending",
    };
  });

  return (
    <section className="flex-1 min-h-0 flex flex-col overflow-y-auto">
      <div className="m-auto w-full max-w-[660px] p-6 sm:p-8 text-center">
        <ThinkingEmoji size="lg" motion="busy" />
        <h1 className="text-[26px] sm:text-[34px] leading-[1.2] font-bold tracking-[-0.015em] mb-3 text-[#f2f5f8]">
          Setting up {fullName || "repository"}
        </h1>
        <p className="text-[#8a96a5] text-[15px] leading-[1.55] mx-auto max-w-[480px]">
          This usually takes under a minute. You can chat as soon as it
          finishes.
        </p>
        <IndexingSteps steps={steps} />
      </div>
    </section>
  );
}

