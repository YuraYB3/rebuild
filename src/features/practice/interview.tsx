"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Check, Eye, RotateCcw } from "lucide-react";
import { UserMarkdown } from "@/components/markdown";
import { Skeleton } from "@/components/page";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/ui/select";
import { INTERVIEW, type InterviewQuestion } from "@/data/interview";
import { Inline } from "@/features/lesson/inline";
import { getLesson, lessonHref } from "@/lib/content";
import { tr } from "@/lib/i18n";
import { choose, getMarks, mark, type Marks } from "@/lib/practice";

const TOPICS = [...new Set(INTERVIEW.map((q) => q.topic))];

/** One random question at a time. Say the answer aloud, then compare. */
export function Interview() {
  const [marks, setMarks] = useState<Marks | null>(null);
  const [topic, setTopic] = useState("all");
  const [level, setLevel] = useState("all");
  const [current, setCurrent] = useState<InterviewQuestion | null>(null);
  const [open, setOpen] = useState(false);

  const fits = (t: string, l: string) => INTERVIEW.filter((q) => (t === "all" || q.topic === t) && (l === "all" || q.level === l));
  const pool = fits(topic, level);
  const draw = (m: Marks, from: InterviewQuestion[]) => {
    const others = from.filter((q) => q.id !== current?.id);
    setCurrent(choose(others.length ? others : from, m, 1)[0] ?? null);
    setOpen(false);
  };
  useEffect(() => {
    let live = true;
    void getMarks("interview").then((m) => {
      if (!live) return;
      setMarks(m);
      setCurrent(choose(INTERVIEW, m, 1)[0]);
    });
    return () => void (live = false);
  }, []);
  if (!marks) return <Skeleton className="h-72" />;

  const rate = async (ok: boolean) => {
    if (!current) return;
    const next = await mark("interview", current.id, ok);
    setMarks(next);
    draw(next, pool);
  };
  const lesson = getLesson(current?.lessonId);
  const ready = pool.filter((q) => marks[q.id]?.ok).length;

  return (
    <div className="max-w-3xl">
      <p className="mb-5 max-w-2xl text-muted-foreground">{tr("A random question, as in a real interview. Answer aloud, in English if you can. Then compare.")}</p>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <SelectField label={tr("Topic")} value={topic} onChange={(t) => { setTopic(t); draw(marks, fits(t, level)); }} options={[{ value: "all", label: tr("All topics") }, ...TOPICS.map((t) => ({ value: t, label: t }))]} />
        <SelectField label={tr("Level")} value={level} onChange={(l) => { setLevel(l); draw(marks, fits(topic, l)); }} options={[{ value: "all", label: tr("Any level") }, { value: "Middle", label: "Middle" }, { value: "Senior", label: "Senior" }]} />
        <span className="ml-auto text-[13px] text-muted-foreground">{tr("{0} of {1} answered well", ready, pool.length)}</span>
      </div>
      {!current ? (
        <p className="rounded-lg border border-dashed px-6 py-10 text-center text-muted-foreground">{tr("No questions on this level here. Choose another topic.")}</p>
      ) : (
        <>
          <article className="rounded-lg border bg-card p-6 sm:p-8">
            <p className="text-[13px] text-muted-foreground">{current.topic} · {current.level}</p>
            <h2 className="mt-3 text-2xl font-semibold leading-snug"><Inline>{current.q}</Inline></h2>
            {open && (
              <div className="mt-6 border-t pt-6">
                <UserMarkdown>{current.a}</UserMarkdown>
                <p className="mt-6 border-l-2 border-flutter pl-4 text-[15px]"><span className="block text-[13px] text-muted-foreground">{tr("They may ask next")}</span><Inline>{current.next}</Inline></p>
                {lesson && <Link href={lessonHref(lesson.id)} className="mt-5 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground hover:underline">{tr("Lesson: {0}", lesson.title)}<ArrowRight className="size-3.5" /></Link>}
              </div>
            )}
          </article>
          {open ? (
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Button variant="outline" className="h-14" onClick={() => void rate(false)}><RotateCcw />{tr("Ask me again")}</Button>
              <Button className="h-14" onClick={() => void rate(true)}><Check />{tr("I'd answer well")}</Button>
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Button variant="outline" className="h-14" onClick={() => draw(marks, pool)}>{tr("Another question")}</Button>
              <Button className="h-14" onClick={() => setOpen(true)}><Eye />{tr("Show answer")}</Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
