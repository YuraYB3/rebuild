"use client";
import { useState } from "react";
import { ArrowLeft, ChevronRight, Ear, Link2, ListOrdered, ListChecks, TextCursorInput, type LucideIcon } from "lucide-react";
import { Skeleton } from "@/components/page";
import { Button } from "@/components/ui/button";
import { useRows } from "@/hooks/use-data";
import { useParam } from "@/hooks/use-param";
import { tr } from "@/lib/i18n";
import { ENGLISH_BANK } from "./banks";
import { Gaps } from "./gaps";
import { Listening } from "./listening";
import { Order } from "./order";
import { Pairs } from "./pairs";
import { Test } from "./test";

const GAMES: { id: string; title: string; text: string; icon: LucideIcon }[] = [
  { id: "grammar", icon: ListChecks, get title() { return tr("Grammar test"); }, get text() { return tr("Tenses, articles, prepositions, modal verbs and more, with an explanation after each answer."); } },
  { id: "pairs", icon: Link2, get title() { return tr("Pairs"); }, get text() { return tr("Match words with their translations, against your own best time."); } },
  { id: "gaps", icon: TextCursorInput, get title() { return tr("Missing word"); }, get text() { return tr("Real sentences with a gap. Four words, one fits."); } },
  { id: "order", icon: ListOrdered, get title() { return tr("Word order"); }, get text() { return tr("Put a mixed-up sentence back together."); } },
  { id: "listen", icon: Ear, get title() { return tr("Listen and write"); }, get text() { return tr("Hear a sentence, and write down what you heard."); } },
];

export function Games() {
  const [game, setGame] = useParam("game");
  const vocab = useRows("vocab");
  const [seed, setSeed] = useState(0);
  const active = GAMES.find((g) => g.id === game);
  if (!active)
    return (
      <ul className="grid gap-3 sm:grid-cols-2">
        {GAMES.map(({ id, title, text, icon: Icon }) => (
          <li key={id}>
            <button onClick={() => setGame(id)} className="flex h-full w-full items-start gap-4 rounded-lg border bg-card p-5 text-left transition-colors hover:bg-accent">
              <Icon className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
              <span className="flex-1"><span className="block font-medium">{title}</span><span className="mt-1 block text-sm text-muted-foreground">{text}</span></span>
              <ChevronRight className="mt-0.5 size-4 text-muted-foreground" />
            </button>
          </li>
        ))}
      </ul>
    );
  if (!vocab) return <Skeleton className="h-64" />;
  const props = { vocab, again: () => setSeed(seed + 1) };
  return (
    <div>
      <div className="mb-6 flex items-center gap-2">
        <Button variant="ghost" size="icon-sm" aria-label={tr("All games")} onClick={() => setGame(null)}><ArrowLeft /></Button>
        <h2 className="text-lg font-semibold">{active.title}</h2>
      </div>
      {active.id === "grammar" ? <Test bank="grammar" title="English test" domain="english" questions={ENGLISH_BANK} intro={active.text} />
        : active.id === "pairs" ? <Pairs key={seed} {...props} />
        : active.id === "gaps" ? <Gaps key={seed} {...props} />
        : active.id === "order" ? <Order key={seed} {...props} />
        : <Listening key={seed} {...props} />}
    </div>
  );
}
