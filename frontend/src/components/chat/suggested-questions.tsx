"use client";

const SUGGESTED_QUESTIONS = [
  {
    title: "Explain the repo",
    description: "Purpose, folder layout and key modules.",
    question: "Give me an overview of this repository and its main folders.",
  },
  {
    title: "Run it locally",
    description: "Install steps, config and commands.",
    question: "How do I set this project up and run it locally?",
  },
  {
    title: "Trace the entry point",
    description: "Follow the code path from start.",
    question:
      "Where is the main entry point and how does the code flow from there?",
  },
];

interface SuggestedQuestionsProps {
  onSelect: (question: string) => void;
}

export function SuggestedQuestions({ onSelect }: SuggestedQuestionsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-4">
      {SUGGESTED_QUESTIONS.map((item) => (
        <button
          key={item.title}
          type="button"
          onClick={() => onSelect(item.question)}
          className="text-left p-3.5 rounded-[14px] bg-[#0e1620]/70 border border-white/8 hover:border-[#1d9bd8]/50 transition-colors cursor-pointer"
        >
          <b className="block text-[13px] font-semibold text-[#f2f5f8] mb-1">
            {item.title}
          </b>
          <span className="block text-xs text-[#8a96a5] leading-[1.45]">
            {item.description}
          </span>
        </button>
      ))}
    </div>
  );
}

