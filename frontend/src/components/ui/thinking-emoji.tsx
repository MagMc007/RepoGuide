import { cn } from "@/lib/utils";

type EmojiSize = "lg" | "md" | "sm";
type EmojiMotion = "idle" | "busy" | "none";

interface ThinkingEmojiProps {
  size?: EmojiSize;
  motion?: EmojiMotion;
  className?: string;
}

const SIZE_CLASSES: Record<EmojiSize, string> = {
  lg: "mx-auto mb-7 size-[180px] sm:size-[224px]",
  md: "mx-auto mb-[22px] size-[150px] sm:size-[188px]",
  sm: "size-[30px] flex-none",
};

const MOTION_CLASSES: Record<EmojiMotion, string> = {
  idle: "rg-emoji-think",
  busy: "rg-emoji-think-busy",
  none: "",
};

export function ThinkingEmoji({
  size = "lg",
  motion = "idle",
  className,
}: ThinkingEmojiProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-center",
        SIZE_CLASSES[size],
        className
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/thinking-emoji.webp"
        alt="RepoGuide thinking mascot"
        className={cn(
          "w-full h-full object-contain select-none pointer-events-none",
          size !== "sm" && "drop-shadow-[0_18px_38px_rgba(255,190,40,0.22)]",
          MOTION_CLASSES[motion]
        )}
      />
    </div>
  );
}

