"use client";
import { useEffect, useState } from "react";
import { ArrowRight, Check, Undo2, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SENTENCES } from "@/data/grammar-tests";
import { tr } from "@/lib/i18n";
import { choose, getMarks, mark, normal, shuffled } from "@/lib/practice";
import { speak } from "@/lib/speech";
import { GameEnd } from "./game-end";

const ROUND = 6;
const items = SENTENCES.map((text) => ({ id: text, text }));

export function Order({ again }: { again: () => void }) {
  const [round, setRound] = useState<string[] | null>(null);
  const [at, setAt] = useState(0);
  const [right, setRight] = useState(0);
  const [started] = useState(() => Date.now());
  useEffect(() => {
    let live = true;
    void getMarks("order").then((m) => live && setRound(choose(items, m, ROUND).map((i) => i.text)));
    return () => void (live = false);
  }, []);
  if (!round) return null;
  if (at === round.length) return <GameEnd title={tr("{0} of {1} right", right, round.length)} name="Word order" started={started} again={again} />;
  return (
    <div className="max-w-2xl">
      <p className="mb-3 text-[13px] tabular-nums text-muted-foreground">{tr("{0} of {1}", at + 1, round.length)}</p>
      <Sentence key={at} text={round[at]} last={at + 1 === round.length} done={(ok) => { if (ok) setRight(right + 1); void mark("order", round[at], ok); }} next={() => setAt(at + 1)} />
    </div>
  );
}

function Sentence({ text, last, done, next }: { text: string; last: boolean; done: (ok: boolean) => void; next: () => void }) {
  // The capital letter and the punctuation would give the first and the last word away.
  const [words] = useState(() => {
    const list = text.replace(/[?.!,]/g, "").split(" ").map((w, i) => (i === 0 && w !== "I" ? w.toLowerCase() : w));
    const mixed = shuffled(list.map((w, id) => ({ w, id })));
    return mixed;
  });
  const [chosen, setChosen] = useState<number[]>([]);
  const [result, setResult] = useState<boolean | null>(null);
  const word = (id: number) => words.find((x) => x.id === id)!.w;
  const check = () => {
    const ok = normal(chosen.map(word).join(" ")) === normal(text);
    setResult(ok);
    done(ok);
  };
  const tile = "rounded-md border bg-card px-3 py-2 text-[15px] transition-colors hover:bg-accent disabled:pointer-events-none";
  return (
    <div>
      <div role="group" aria-label={tr("Your sentence")} className="flex min-h-15 flex-wrap items-center gap-2 border-b-2 border-english pb-3">
        {chosen.length ? chosen.map((id, i) => <button key={id} className={tile} disabled={result !== null} onClick={() => setChosen(chosen.filter((_, j) => j !== i))}>{word(id)}</button>) : <span className="text-muted-foreground">{tr("Choose the first word")}</span>}
      </div>
      {result === null ? (
        <>
          <div role="group" aria-label={tr("Words")} className="mt-4 flex min-h-24 flex-wrap content-start gap-2">
            {words.filter((x) => !chosen.includes(x.id)).map((x) => <button key={x.id} className={tile} onClick={() => setChosen([...chosen, x.id])}>{x.w}</button>)}
          </div>
          <div className="mt-4 flex gap-2">
            <Button variant="outline" disabled={!chosen.length} onClick={() => setChosen(chosen.slice(0, -1))}><Undo2 />{tr("Undo")}</Button>
            <Button disabled={chosen.length < words.length} onClick={check}><Check />{tr("Check")}</Button>
          </div>
        </>
      ) : (
        <div className="mt-4" aria-live="polite">
          <p className="text-[13px] text-muted-foreground">{result ? tr("Exactly.") : tr("The correct version")}</p>
          <p className="mt-0.5 flex items-center gap-2 font-reading text-xl">{text}<Button variant="ghost" size="icon-sm" aria-label={tr("Listen")} onClick={() => speak(text)}><Volume2 /></Button></p>
          <Button autoFocus className="mt-5" onClick={next}>{last ? tr("See the result") : tr("Next sentence")}<ArrowRight /></Button>
        </div>
      )}
    </div>
  );
}
