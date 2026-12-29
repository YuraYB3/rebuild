"use client";
import { useEffect, useState } from "react";
import { ArrowRight, Volume2 } from "lucide-react";
import { Empty } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { VocabCard } from "@/lib/db/types";
import { tr } from "@/lib/i18n";
import { choose, getMarks, mark, normal, sameText } from "@/lib/practice";
import { speak } from "@/lib/speech";
import { cn } from "@/lib/utils";
import { GameEnd } from "./game-end";

const ROUND = 6;

export function Listening({ vocab, again }: { vocab: VocabCard[]; again: () => void }) {
  const [round, setRound] = useState<{ id: string; text: string }[] | null>(null);
  const [at, setAt] = useState(0);
  const [value, setValue] = useState("");
  const [shown, setShown] = useState(false);
  const [right, setRight] = useState(0);
  const [started] = useState(() => Date.now());
  useEffect(() => {
    let live = true;
    void getMarks("listen").then((m) => {
      const usable = vocab.filter((v) => v.example && v.example.split(" ").length <= 14).map((v) => ({ id: v.id, text: v.example }));
      if (live) setRound(choose(usable, m, ROUND));
    });
    return () => void (live = false);
    // One round is fixed when it begins.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (typeof window !== "undefined" && !("speechSynthesis" in window)) return <Empty title={tr("This browser can't read aloud")}>{tr("Open RE:BUILD in another browser to play this game.")}</Empty>;
  if (!round) return null;
  if (!round.length) return <Empty title={tr("Not enough words yet")}>{tr("Words need an example sentence for this game.")}</Empty>;
  const s = round[at];
  if (!s) return <GameEnd title={tr("{0} of {1} right", right, round.length)} name="Listening" started={started} again={again} />;
  const ok = sameText(value, s.text);
  const heard = new Set(normal(value).split(" "));
  const submit = () => {
    if (shown) {
      setShown(false);
      setValue("");
      setAt(at + 1);
      if (round[at + 1]) speak(round[at + 1].text);
      return;
    }
    setShown(true);
    if (ok) setRight(right + 1);
    void mark("listen", s.id, ok);
  };
  return (
    <form className="max-w-2xl" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <p className="mb-3 text-[13px] tabular-nums text-muted-foreground">{tr("{0} of {1}", at + 1, round.length)}</p>
      <Button type="button" variant="outline" size="lg" className="mb-4" onClick={() => speak(s.text)}><Volume2 />{tr("Play the sentence")}</Button>
      <Input aria-label={tr("What you heard")} placeholder={tr("Write what you heard")} value={value} onChange={(e) => setValue(e.target.value)} readOnly={shown} autoComplete="off" autoCorrect="off" spellCheck={false} />
      {shown && (
        <div className="mt-4 border-l-2 border-english pl-4" aria-live="polite">
          <p className="text-[13px] text-muted-foreground">{ok ? tr("Exactly.") : tr("Underlined words are missing in your version, or spelled differently.")}</p>
          <p className="mt-0.5 font-reading text-lg">{s.text.split(" ").map((w, i) => <span key={i}><span className={cn(!heard.has(normal(w)) && normal(w) && "underline decoration-discover decoration-2 underline-offset-4")}>{w}</span> </span>)}</p>
        </div>
      )}
      <Button type="submit" className="mt-4" variant={shown ? "default" : "secondary"}>{shown ? (at + 1 === round.length ? tr("See the result") : tr("Next sentence")) : tr("Check")}{shown && <ArrowRight />}</Button>
    </form>
  );
}
