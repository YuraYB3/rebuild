"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { DomainTag } from "@/components/domain";
import { Empty, Page, PageHeader, Skeleton } from "@/components/page";
import { Inline } from "@/features/lesson/inline";
import { rateLesson, rateWord } from "@/features/lesson/actions";
import { startSession, useActiveSession } from "@/features/session/store";
import { useProgressMap, useRows } from "@/hooks/use-data";
import { useParam } from "@/hooks/use-param";
import { getLesson, lessonHref, LESSONS } from "@/lib/content";
import { seeded } from "@/lib/planner";
import { toDay } from "@/lib/dates";
import { intervalLabel, isDue, preview, RATINGS, type RatingValue } from "@/lib/srs";
import { speak } from "@/lib/speech";

type Deck = "all" | "vocab" | "lessons";
interface Queued { kind: "vocab" | "lesson"; id: string }
const NEW_WORDS = 8;

export function ReviewPage() {
  const [param, setParam] = useParam("deck");
  const deck: Deck = param === "vocab" || param === "lessons" ? param : "all";
  return (
    <Page className="max-w-3xl">
      <PageHeader title="Review" description="Recall it first, then look. The harder it feels, the more it helps.">
        <Segmented<Deck> label="What to review" value={deck} onChange={(d) => setParam(d === "all" ? null : d)} options={[{ value: "all", label: "Everything" }, { value: "vocab", label: "Words" }, { value: "lessons", label: "Concepts" }]} />
      </PageHeader>
      <ReviewSession key={deck} deck={deck} />
    </Page>
  );
}

function ReviewSession({ deck }: { deck: Deck }) {
  const vocab = useRows("vocab");
  const progress = useProgressMap();
  const session = useActiveSession();
  // Fixed when the session begins, so that answered cards don't reshuffle the rest.
  const [queue, setQueue] = useState<Queued[] | null>(null);
  const [at, setAt] = useState(0);
  const [open, setOpen] = useState(false);
  const saving = useRef(false);

  const build = useCallback(
    (withNew: boolean): Queued[] => {
      if (!vocab || !progress) return [];
      const lessons = LESSONS.filter((l) => isDue(progress.get(l.id)?.dueAt ?? null)).map((l) => ({ kind: "lesson" as const, id: l.id }));
      const due = vocab.filter((v) => isDue(v.dueAt)).sort((a, b) => a.dueAt!.localeCompare(b.dueAt!));
      const fresh = withNew ? vocab.filter((v) => !v.firstReviewedAt).sort((a, b) => Number(b.createdAt > a.createdAt) - Number(b.createdAt < a.createdAt)).slice(0, NEW_WORDS) : [];
      const words = [...due, ...fresh].map((v) => ({ kind: "vocab" as const, id: v.id }));
      return deck === "vocab" ? words : deck === "lessons" ? lessons : [...lessons, ...words];
    },
    [vocab, progress, deck],
  );
  if (queue === null && vocab && progress) setQueue(build(deck !== "lessons"));

  const current = queue?.[at];
  const word = current?.kind === "vocab" ? vocab?.find((v) => v.id === current.id) : undefined;
  const lesson = current?.kind === "lesson" ? getLesson(current.id) : undefined;
  const srs = word?.srs ?? (lesson && progress?.get(lesson.id)?.srs) ?? null;

  const rate = useCallback(
    async (rating: RatingValue) => {
      if (!current || saving.current) return;
      saving.current = true;
      // Saved before the next card appears, so that closing the page can't lose an answer.
      await (current.kind === "vocab" ? rateWord(current.id, rating) : rateLesson(current.id, rating)).finally(() => (saving.current = false));
      setOpen(false);
      setAt((n) => n + 1);
      if (rating === 1) setQueue((q) => (q && q.filter((x) => x.id === current.id).length < 3 ? [...q, current] : q));
    },
    [current],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest("input, textarea, [role=dialog]")) return;
      if (!open && current && (e.key === " " || e.key === "Enter") && !(e.target as HTMLElement).closest("button, a")) {
        e.preventDefault();
        setOpen(true);
      } else if (open && ["1", "2", "3", "4"].includes(e.key)) void rate(Number(e.key) as RatingValue);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, current, rate]);

  if (!queue || !vocab) return <Skeleton className="h-72" />;
  if (!current)
    return (
      <Empty
        title={at ? `Done. You reviewed ${at} ${at === 1 ? "card" : "cards"}.` : "Nothing is due right now"}
        action={
          <div className="flex flex-wrap justify-center gap-2">
            {deck !== "lessons" && vocab.some((v) => !v.firstReviewedAt) && <Button onClick={() => { setQueue(build(true)); setAt(0); }}>Learn {NEW_WORDS} new words</Button>}
            <Button asChild variant="outline"><Link href="/">Back to dashboard</Link></Button>
          </div>
        }
      >
        {at ? "Each card comes back shortly before you would forget it." : "Concepts appear here after you complete a lesson."}
      </Empty>
    );

  const next = preview(srs);
  const question = lesson && lesson.quiz[Math.floor(seeded(`${lesson.id}:${toDay()}:${at}`)() * lesson.quiz.length)];

  return (
    <div>
      <div className="mb-3 flex items-center justify-between text-[13px] text-muted-foreground">
        <span className="tabular-nums">{at + 1} of {queue.length}</span>
        {!session && <button className="hover:text-foreground" onClick={() => startSession({ title: "Review", domain: lesson?.domain ?? "english", href: `/review${deck === "all" ? "" : `?deck=${deck}`}`, targetMinutes: 10 })}>Start timer</button>}
      </div>
      <div className="flex min-h-72 flex-col rounded-lg border bg-card p-6 sm:p-8" aria-live="polite">
        {word && (
          <>
            <div className="flex items-center justify-between text-[13px] text-muted-foreground"><span>{word.topic || "Your words"}</span>{!word.firstReviewedAt && <span>New word</span>}</div>
            <div className="my-auto py-6">
              <div className="flex items-center gap-2">
                <p className="text-3xl font-semibold">{word.term}</p>
                <Button variant="ghost" size="icon-sm" aria-label={`Hear “${word.term}”`} onClick={() => speak(word.term)}><Volume2 /></Button>
              </div>
              {open ? (
                <div className="mt-4 space-y-2">
                  <p className="text-lg">{word.definition}</p>
                  {word.translation && <p className="text-muted-foreground">{word.translation}</p>}
                  {word.example && <p className="border-l-2 border-input pl-4 font-reading text-[17px] text-muted-foreground">{word.example}</p>}
                  {word.note && <p className="text-sm">{word.note}</p>}
                </div>
              ) : <p className="mt-3 text-muted-foreground">What does it mean? Try to use it in a sentence.</p>}
            </div>
          </>
        )}
        {lesson && question && (
          <>
            <div className="flex items-center justify-between text-[13px] text-muted-foreground"><DomainTag domain={lesson.domain} /><Link href={lessonHref(lesson.id)} className="hover:text-foreground hover:underline">{lesson.title}</Link></div>
            <div className="my-auto py-6">
              <p className="text-xl font-medium leading-snug"><Inline>{question.q}</Inline></p>
              {open ? (
                <div className="mt-4 space-y-2">
                  <p className="text-lg"><Inline>{question.options[question.answer]}</Inline></p>
                  <p className="border-l-2 border-input pl-4 text-muted-foreground"><Inline>{question.why}</Inline></p>
                </div>
              ) : <p className="mt-3 text-muted-foreground">Answer in your own words before you look.</p>}
            </div>
          </>
        )}
        {!word && !lesson && <p className="my-auto text-muted-foreground">This card was removed. <button className="underline" onClick={() => setAt(at + 1)}>Continue</button></p>}
      </div>
      {(word || lesson) && (open ? (
        <div className="mt-4 grid grid-cols-4 gap-2">
          {RATINGS.map((r) => (
            <Button key={r.value} variant={r.value === 3 ? "default" : "outline"} className="h-14 flex-col gap-0.5" onClick={() => void rate(r.value)}>
              <span>{r.label}</span><span className="text-xs font-normal opacity-70">{intervalLabel(next[r.value])}</span>
            </Button>
          ))}
        </div>
      ) : (
        <Button className="mt-4 h-14 w-full" onClick={() => setOpen(true)}>Show answer</Button>
      ))}
      <p className="mt-3 hidden text-center text-xs text-muted-foreground md:block">Space shows the answer. Keys 1 to 4 rate it.</p>
    </div>
  );
}
