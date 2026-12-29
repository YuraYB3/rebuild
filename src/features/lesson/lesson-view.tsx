"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { Bookmark, Check, Clock, NotebookPen, Play, RotateCcw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DomainBrick, DomainTag } from "@/components/domain";
import { Page, SectionTitle } from "@/components/page";
import { useRow, useRows } from "@/hooks/use-data";
import { startSession, useActiveSession } from "@/features/session/store";
import { DIFFICULTY_LABEL, getLesson, lessonHref, LESSONS } from "@/lib/content";
import { relativeDay } from "@/lib/dates";
import { patch } from "@/lib/db/repo";
import { DOMAIN_META } from "@/lib/domains";
import { cn } from "@/lib/utils";
import { completeLesson, markKnown, openLesson, reopenLesson } from "./actions";
import { Highlights } from "./highlights";
import { LessonNotes } from "./lesson-notes";
import { Inline } from "./inline";
import { Quiz } from "./quiz";
import { lang, tr } from "@/lib/i18n";

/** Gets an id and not the lesson itself, because the server only knows the English version of it. */
export function LessonView({ id, children, uk }: { id: string; children: React.ReactNode; uk?: React.ReactNode }) {
  const lesson = getLesson(id)!;
  const article = useRef<HTMLDivElement>(null);
  const progress = useRow("lessonProgress", lesson.id);
  const session = useActiveSession();
  const media = useRows("media")?.filter((m) => m.lessonIds.includes(lesson.id)) ?? [];
  const done = progress?.status === "completed";
  const domain = DOMAIN_META[lesson.domain];
  const siblings = LESSONS.filter((l) => l.domain === lesson.domain);
  const next = siblings[siblings.findIndex((l) => l.id === lesson.id) + 1];

  useEffect(() => void openLesson(lesson.id), [lesson.id]);

  const complete = async () => {
    await completeLesson(lesson.id);
    toast.success(tr("Lesson completed"), { description: tr("I'll bring it back for a short check in a few days.") });
  };

  return (
    <Page className="max-w-6xl">
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_260px]">
        <article className="min-w-0 max-w-[68ch]">
          <header className="mb-8 border-b pb-7">
            <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted-foreground">
              <Link href={domain.href} className="hover:text-foreground"><DomainTag domain={lesson.domain} className="text-inherit" /></Link>
              <span>{lesson.category}</span>
              <span>{DIFFICULTY_LABEL[lesson.difficulty]}</span>
              <span className="inline-flex items-center gap-1"><Clock className="size-3.5" />{tr("{0} min", lesson.minutes)}</span>
            </div>
            <h1 className="text-[28px] font-semibold leading-tight md:text-4xl">{lesson.title}</h1>
            <p className="mt-3 font-reading text-lg leading-relaxed text-muted-foreground"><Inline>{lesson.summary}</Inline></p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {session?.lessonId !== lesson.id && (
                <Button onClick={() => startSession({ title: lesson.title, domain: lesson.domain, lessonId: lesson.id, href: lessonHref(lesson.id), targetMinutes: lesson.minutes })}>
                  <Play />{tr("Start session")}
                </Button>
              )}
              <Button variant="outline" aria-pressed={!!progress?.bookmarked} onClick={() => void patch("lessonProgress", lesson.id, { bookmarked: !progress?.bookmarked })}>
                <Bookmark className={cn(progress?.bookmarked && "fill-current")} />
                {progress?.bookmarked ? tr("Bookmarked") : tr("Bookmark")}
              </Button>
              {!done && progress !== undefined && (
                <Button variant="ghost" onClick={() => void markKnown(lesson.id).then(() => toast(tr("Moved to your refresh queue"), { description: tr("No need to learn it again. You'll get a quick check instead.") }))}>
                  <Sparkles />{tr("I already know this")}
                </Button>
              )}
              {done && (
                <Badge className="h-7 gap-1.5 px-2">
                  <Check className="size-3.5" />
                  {progress.track === "refresh" ? tr("Known") : tr("Completed")}
                  {progress.dueAt && tr(" · next check {0}", relativeDay(progress.dueAt))}
                </Badge>
              )}
            </div>
          </header>

          <div ref={article} className="reading [&>:first-child]:mt-0">{lang() === "uk" && uk ? uk : children}</div>

          <Quiz key={lesson.id} lesson={lesson} best={progress?.quizScore ?? null} />

          <section className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t pt-6">
            {done ? (
              <Button variant="ghost" size="sm" onClick={() => void reopenLesson(lesson.id)}><RotateCcw />{tr("Mark as not completed")}</Button>
            ) : (
              <Button size="lg" onClick={() => void complete()} disabled={progress === undefined}><Check />{tr("Complete lesson")}</Button>
            )}
            {next && (
              <Link href={lessonHref(next.id)} className="group text-right text-sm">
                <span className="block text-xs text-muted-foreground">{tr("Next in {0}", domain.short)}</span>
                <span className="font-medium group-hover:underline">{next.title}</span>
              </Link>
            )}
          </section>
        </article>

        <aside className="space-y-8 lg:sticky lg:top-10 lg:max-h-[calc(100dvh-7rem)] lg:self-start lg:overflow-y-auto">
          <LessonNotes lessonId={lesson.id} value={progress === undefined ? undefined : (progress?.note ?? "")} />
          <Highlights lesson={lesson} article={article} />
          {lesson.related.length > 0 && (
            <section>
              <SectionTitle className="mb-1">{tr("Related")}</SectionTitle>
              <ul>
                {lesson.related.map((id) => {
                  const l = getLesson(id);
                  return l && (
                    <li key={id}>
                      <Link href={lessonHref(id)} className="flex items-baseline gap-2.5 rounded-md py-1.5 text-sm text-muted-foreground hover:text-foreground">
                        <DomainBrick domain={l.domain} />{l.title}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
          {media.length > 0 && (
            <section>
              <SectionTitle className="mb-1">{tr("In your library")}</SectionTitle>
              <ul>
                {media.map((m) => (
                  <li key={m.id}>
                    <Link href={`/library?tab=media&entry=${encodeURIComponent(m.id)}`} className="block py-1.5 text-sm text-muted-foreground hover:text-foreground">
                      {m.title} <span className="text-xs">({m.creator})</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <Link href="/library?tab=notes" className="inline-flex items-center gap-2 text-[13px] text-muted-foreground hover:text-foreground"><NotebookPen className="size-4" />{tr("All notes")}</Link>
        </aside>
      </div>
    </Page>
  );
}
