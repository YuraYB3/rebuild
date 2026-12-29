"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Empty } from "@/components/page";
import { Button } from "@/components/ui/button";
import type { VocabCard } from "@/lib/db/types";
import { tr } from "@/lib/i18n";
import { choose, getMarks, mark, shuffled } from "@/lib/practice";
import { findWord } from "@/lib/gap";
import { Choices } from "./choice";
import { GameEnd } from "./game-end";

const ROUND = 8;
interface Gap { id: string; before: string; after: string; options: string[]; answer: number; word: VocabCard }

const bare = (term: string) => term.replace(/^to /, "");

export function Gaps({ vocab, again }: { vocab: VocabCard[]; again: () => void }) {
  const [gaps, setGaps] = useState<Gap[] | null>(null);
  const [at, setAt] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [right, setRight] = useState(0);
  const [started] = useState(() => Date.now());
  const next = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let live = true;
    void getMarks("words").then((marks) => {
      if (!live) return;
      const usable = vocab.flatMap((word) => {
        const found = findWord(word.example, word.term);
        return found ? [{ id: word.id, word, found }] : [];
      });
      setGaps(
        choose(usable, marks, ROUND).map(({ id, word, found }) => {
          // Verbs next to verbs, so that the form alone doesn't give the answer away.
          const verb = word.term.startsWith("to ");
          const others = shuffled(vocab.filter((v) => v.id !== id && v.term.startsWith("to ") === verb)).slice(0, 3);
          const options = shuffled([word, ...others]);
          return { id, word, ...found, options: options.map((v) => bare(v.term)), answer: options.indexOf(word) };
        }),
      );
    });
    return () => void (live = false);
    // One round is fixed when it begins.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (chosen !== null) next.current?.focus({ preventScroll: true });
  }, [chosen]);

  if (!gaps) return null;
  if (!gaps.length) return <Empty title={tr("Not enough words yet")}>{tr("Words need an example sentence for this game.")}</Empty>;
  const g = gaps[at];
  if (!g) return <GameEnd title={tr("{0} of {1} right", right, gaps.length)} name="Missing words" started={started} again={again} />;
  const answer = (i: number) => {
    setChosen(i);
    if (i === g.answer) setRight(right + 1);
    void mark("words", g.id, i === g.answer);
  };
  return (
    <div className="max-w-2xl">
      <p className="mb-3 text-[13px] tabular-nums text-muted-foreground">{tr("{0} of {1}", at + 1, gaps.length)}</p>
      <p className="mb-5 font-reading text-xl leading-relaxed">{g.before}<span className="mx-0.5 inline-block min-w-20 border-b-2 border-english text-center">{chosen === null ? "\u00a0" : bare(g.word.term)}</span>{g.after}</p>
      <Choices options={g.options} answer={g.answer} chosen={chosen} onChoose={answer} />
      {chosen !== null && (
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4" aria-live="polite">
          <p className="border-l-2 border-input pl-3.5 text-[15px] text-muted-foreground"><span className="text-foreground">{g.word.term}</span>: {g.word.definition}{g.word.translation && ` · ${g.word.translation}`}</p>
          <Button ref={next} onClick={() => { setChosen(null); setAt(at + 1); }}>{at + 1 === gaps.length ? tr("See the result") : tr("Next sentence")}<ArrowRight /></Button>
        </div>
      )}
    </div>
  );
}
