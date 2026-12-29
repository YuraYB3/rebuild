"use client";
import { useEffect, useState } from "react";
import { Empty } from "@/components/page";
import type { VocabCard } from "@/lib/db/types";
import { getMeta, setMeta } from "@/lib/db";
import { tr } from "@/lib/i18n";
import { secondsSince, shuffled } from "@/lib/practice";
import { cn } from "@/lib/utils";
import { GameEnd } from "./game-end";

const SIZE = 6;
const BEST = "practice:pairs-best";

export function Pairs({ vocab, again }: { vocab: VocabCard[]; again: () => void }) {
  const [words] = useState(() => {
    const seen = new Set<string>();
    return shuffled(vocab.filter((v) => v.translation)).filter((v) => !seen.has(v.translation) && seen.add(v.translation)).slice(0, SIZE);
  });
  const [right] = useState(() => shuffled(words));
  const [started] = useState(() => Date.now());
  const [picked, setPicked] = useState<{ side: "term" | "translation"; id: string } | null>(null);
  const [done, setDone] = useState<string[]>([]);
  const [wrong, setWrong] = useState<string[]>([]);
  const [slips, setSlips] = useState(0);
  const [time, setTime] = useState<{ now: number; best: number | null } | null>(null);
  useEffect(() => {
    if (!wrong.length) return;
    const t = setTimeout(() => setWrong([]), 500);
    return () => clearTimeout(t);
  }, [wrong]);

  if (words.length < SIZE) return <Empty title={tr("Not enough words yet")}>{tr("This game needs {0} words with a translation.", SIZE)}</Empty>;

  const pick = async (side: "term" | "translation", id: string) => {
    if (done.includes(id)) return;
    if (!picked || picked.side === side) return setPicked({ side, id });
    setPicked(null);
    if (picked.id !== id) {
      setSlips(slips + 1);
      return setWrong([`${side}:${id}`, `${picked.side}:${picked.id}`]);
    }
    setDone([...done, id]);
    if (done.length + 1 === words.length) {
      const now = secondsSince(started);
      const best = (await getMeta<number>(BEST)) ?? null;
      if (best === null || now < best) await setMeta(BEST, now);
      setTime({ now, best });
    }
  };
  if (time)
    return (
      <GameEnd title={tr("All pairs in {0} s", time.now)} name="Word pairs" started={started} again={again}>
        <p className="mt-1 text-muted-foreground">
          {time.best === null ? tr("That is the time to compare with.") : time.now < time.best ? tr("A new best. It was {0} s before.", time.best) : tr("Your best is {0} s.", time.best)} {slips > 0 && tr("Wrong pairs: {0}.", slips)}
        </p>
      </GameEnd>
    );

  const column = (side: "term" | "translation", list: VocabCard[]) => (
    <div className="grid gap-2">
      {list.map((v) => {
        const on = picked?.side === side && picked.id === v.id;
        return (
          <button
            key={v.id}
            aria-pressed={on}
            disabled={done.includes(v.id)}
            onClick={() => void pick(side, v.id)}
            className={cn(
              "min-h-14 rounded-md border px-3 py-2 text-left text-[15px] transition-colors hover:bg-accent disabled:border-transparent disabled:bg-english/12 disabled:text-muted-foreground",
              on && "border-foreground/60 bg-accent",
              wrong.includes(`${side}:${v.id}`) && "border-destructive/60 bg-destructive/8",
            )}
          >
            {v[side]}
          </button>
        );
      })}
    </div>
  );
  return <div className="grid max-w-2xl grid-cols-2 gap-3">{column("term", words)}{column("translation", right)}</div>;
}
