"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { SelectField } from "@/components/ui/select";
import { Inline } from "@/features/lesson/inline";
import type { Domain } from "@/lib/domains";
import { tr } from "@/lib/i18n";
import { choose, getMarks, logRound, mark, shuffled, type Bank } from "@/lib/practice";
import { plural } from "@/lib/utils";
import { Choices } from "./choice";

export interface Question { id: string; topic: string; q: string; code?: string; options: string[]; answer: number; why: string }

const mix = (q: Question): Question => {
  const order = shuffled(q.options.map((_, i) => i));
  return { ...q, options: order.map((i) => q.options[i]), answer: order.indexOf(q.answer) };
};

/** A round of questions with the explanation after each one, and the missed ones again at the end. */
export function Test({ bank, title, domain, questions, intro }: { bank: Bank; title: string; domain: Domain; questions: Question[]; intro: string }) {
  const [topic, setTopic] = useState("all");
  const [size, setSize] = useState("10");
  const [round, setRound] = useState<Question[] | null>(null);
  const topics = useMemo(() => [...new Set(questions.map((q) => q.topic))].sort(), [questions]);
  const pool = topic === "all" ? questions : questions.filter((q) => q.topic === topic);

  const start = async () => setRound(choose(pool, await getMarks(bank), Number(size)).map(mix));
  if (round) return <Round key={round.map((q) => q.id).join()} {...{ bank, title, domain, round }} again={() => void start()} repeat={(missed) => setRound(shuffled(missed).map(mix))} close={() => setRound(null)} />;
  return (
    <div>
      <p className="mb-5 max-w-2xl text-muted-foreground">{intro}</p>
      <div className="flex flex-wrap items-center gap-2">
        <SelectField label={tr("Topic")} value={topic} onChange={setTopic} options={[{ value: "all", label: tr("All topics") }, ...topics.map((t) => ({ value: t, label: t }))]} />
        <SelectField label={tr("Length")} value={size} onChange={setSize} options={[5, 10, 20].map((n) => ({ value: String(n), label: plural(n, "question") }))} />
        <Button onClick={() => void start()}><Play />{tr("Start the test")}</Button>
      </div>
      <p className="mt-3 text-[13px] text-muted-foreground">{tr("In this set: {0}. New ones and those you missed come up more often.", plural(pool.length, "question"))}</p>
    </div>
  );
}

function Round({ bank, title, domain, round, again, repeat, close }: { bank: Bank; title: string; domain: Domain; round: Question[]; again: () => void; repeat: (missed: Question[]) => void; close: () => void }) {
  const [at, setAt] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [missed, setMissed] = useState<Question[]>([]);
  const [started] = useState(() => Date.now());
  const [logged, setLogged] = useState(0);
  const next = useRef<HTMLButtonElement>(null);
  const q = round[at];

  const answer = (i: number) => {
    if (chosen !== null || !q || i >= q.options.length) return;
    setChosen(i);
    if (i !== q.answer) setMissed((m) => [...m, q]);
    void mark(bank, q.id, i === q.answer);
  };
  const go = () => {
    setChosen(null);
    setAt(at + 1);
    if (at + 1 === round.length) void logRound(title, domain, started).then(setLogged);
  };
  useEffect(() => {
    if (chosen !== null) next.current?.focus({ preventScroll: true });
  }, [chosen]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest("input, textarea, [role=dialog], [role=listbox]")) return;
      if (/^[1-9]$/.test(e.key)) answer(Number(e.key) - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!q) {
    const right = round.length - missed.length;
    return (
      <div className="max-w-2xl">
        <h2 className="text-xl font-semibold">{tr("{0} of {1} right", right, round.length)}</h2>
        <p className="mt-1 text-muted-foreground">
          {missed.length ? tr("The ones you missed are the useful part. Look at them once more.") : tr("Nothing missed this time.")}
          {logged > 0 && ` ${tr("{0} min added to your learning time.", logged)}`}
        </p>
        {missed.length > 0 && (
          <ul className="mt-6 divide-y border-y">
            {missed.map((m) => (
              <li key={m.id} className="py-4">
                <p className="font-medium"><Inline>{m.q}</Inline></p>
                <p className="mt-1"><Inline>{m.options[m.answer]}</Inline></p>
                <p className="mt-1 text-sm text-muted-foreground"><Inline>{m.why}</Inline></p>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-6 flex flex-wrap gap-2">
          {missed.length > 0 && <Button onClick={() => repeat(missed)}>{tr("Repeat the missed ones")}</Button>}
          <Button variant={missed.length ? "outline" : "default"} onClick={again}>{tr("New test")}</Button>
          <Button variant="ghost" onClick={close}>{tr("Finish")}</Button>
        </div>
      </div>
    );
  }
  return (
    <div className="max-w-2xl">
      <div className="mb-2 flex justify-between text-[13px] text-muted-foreground"><span>{q.topic}</span><span className="tabular-nums">{tr("{0} of {1}", at + 1, round.length)}</span></div>
      <Progress label={tr("Progress")} value={(at / round.length) * 100} />
      <p className="mb-4 mt-6 text-lg font-medium leading-snug"><Inline>{q.q}</Inline></p>
      {q.code && <pre className="mb-4 overflow-x-auto rounded-md border bg-card p-4 font-mono text-[13px] leading-relaxed"><code>{q.code}</code></pre>}
      <Choices options={q.options} answer={q.answer} chosen={chosen} onChoose={answer} />
      <div aria-live="polite">{chosen !== null && <p className="mt-4 border-l-2 border-input pl-3.5 text-[15px] text-muted-foreground"><Inline>{q.why}</Inline></p>}</div>
      <div className="mt-6 flex items-center justify-between">
        <Button variant="ghost" onClick={close}>{tr("Stop")}</Button>
        {chosen !== null && <Button ref={next} onClick={go}>{at + 1 === round.length ? tr("See the result") : tr("Next question")}<ArrowRight /></Button>}
      </div>
    </div>
  );
}
