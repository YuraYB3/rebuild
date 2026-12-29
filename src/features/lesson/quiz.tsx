"use client";
import { useState } from "react";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { LessonMeta } from "@/lib/content";
import { patch, table } from "@/lib/db/repo";
import { cn } from "@/lib/utils";
import { Inline } from "./inline";
import { tr } from "@/lib/i18n";

export function Quiz({ lesson, best }: { lesson: LessonMeta; best: number | null }) {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const total = lesson.quiz.length;
  const answered = Object.keys(answers).length;
  const correct = lesson.quiz.filter((q, i) => answers[i] === q.answer).length;

  const choose = async (question: number, option: number) => {
    if (answers[question] !== undefined) return;
    const next = { ...answers, [question]: option };
    setAnswers(next);
    if (Object.keys(next).length === total) {
      const result = lesson.quiz.filter((q, i) => next[i] === q.answer).length / total;
      const current = await table("lessonProgress").get(lesson.id);
      if (result > (current?.quizScore ?? -1)) await patch("lessonProgress", lesson.id, { quizScore: result });
    }
  };

  return (
    <section className="mt-12 border-t pt-8" aria-labelledby="quiz-title">
      <div className="mb-5 flex items-baseline justify-between gap-4">
        <h2 id="quiz-title" className="text-xl font-semibold">{tr("Check your understanding")}</h2>
        {best !== null && <span className="text-[13px] text-muted-foreground">{tr("Best so far: {0} of {1}", Math.round(best * total), total)}</span>}
      </div>
      <ol className="space-y-8">
        {lesson.quiz.map((q, i) => {
          const chosen = answers[i];
          const open = chosen === undefined;
          return (
            <li key={i}>
              <p className="mb-3 font-medium"><Inline>{q.q}</Inline></p>
              <div className="grid gap-2">
                {q.options.map((o, j) => {
                  const right = !open && j === q.answer;
                  const wrong = !open && j === chosen && j !== q.answer;
                  return (
                    <button
                      key={j}
                      disabled={!open}
                      onClick={() => void choose(i, j)}
                      className={cn(
                        "flex items-start gap-3 rounded-md border px-3.5 py-2.5 text-left text-[15px] transition-colors",
                        open && "hover:border-input hover:bg-accent",
                        !open && !right && !wrong && "opacity-55",
                        right && "border-english bg-english/12",
                        wrong && "border-destructive/60 bg-destructive/8",
                      )}
                    >
                      <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center text-xs text-muted-foreground">
                        {right ? <Check className="size-4 text-foreground" /> : wrong ? <X className="size-4 text-destructive" /> : String.fromCharCode(65 + j)}
                      </span>
                      <span><Inline>{o}</Inline>{right && <span className="sr-only">{" "}{tr("(correct)")}</span>}</span>
                    </button>
                  );
                })}
              </div>
              {!open && <p className="mt-3 border-l-2 border-input pl-3.5 text-[15px] text-muted-foreground"><Inline>{q.why}</Inline></p>}
            </li>
          );
        })}
      </ol>
      {answered === total && (
        <div className="mt-6 flex items-center gap-4 text-sm">
          <p>{correct === total ? tr("All correct.") : tr("{0} of {1} correct. The explanations above are the useful part.", correct, total)}</p>
          <Button variant="outline" size="sm" onClick={() => setAnswers({})}>{tr("Try again")}</Button>
        </div>
      )}
    </section>
  );
}
