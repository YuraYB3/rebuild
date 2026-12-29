"use client";
import { Check, X } from "lucide-react";
import { Inline } from "@/features/lesson/inline";
import { tr } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Answers to choose from. After the choice, the right one is shown. */
export function Choices({ options, answer, chosen, onChoose }: { options: string[]; answer: number; chosen: number | null; onChoose: (i: number) => void }) {
  const open = chosen === null;
  return (
    <div className="grid gap-2">
      {options.map((o, j) => {
        const right = !open && j === answer;
        const wrong = !open && j === chosen && j !== answer;
        return (
          <button
            key={j}
            aria-disabled={!open}
            onClick={() => open && onChoose(j)}
            className={cn(
              "flex items-start gap-3 rounded-md border px-3.5 py-2.5 text-left text-[15px] transition-colors",
              open ? "hover:border-input hover:bg-accent" : "cursor-default",
              !open && !right && !wrong && "opacity-55",
              right && "border-english bg-english/12",
              wrong && "border-destructive/60 bg-destructive/8",
            )}
          >
            <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center text-xs text-muted-foreground">
              {right ? <Check className="size-4 text-foreground" /> : wrong ? <X className="size-4 text-destructive" /> : j + 1}
            </span>
            <span><Inline>{o}</Inline>{right && <span className="sr-only"> {tr("(correct)")}</span>}</span>
          </button>
        );
      })}
    </div>
  );
}
