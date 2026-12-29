"use client";
import Link from "next/link";
import { Bookmark, Check } from "lucide-react";
import { DomainBrick } from "@/components/domain";
import { DIFFICULTY_LABEL, lessonHref, type LessonMeta } from "@/lib/content";
import { Inline } from "@/features/lesson/inline";
import type { LessonProgress } from "@/lib/db/types";
import { relativeDay } from "@/lib/dates";
import { isDue } from "@/lib/srs";
import { tr } from "@/lib/i18n";

export function LessonRow({ lesson, progress, showDomain, showCategory }: { lesson: LessonMeta; progress?: LessonProgress; showDomain?: boolean; showCategory?: boolean }) {
  const status =
    progress?.status === "completed" ? (progress.dueAt ? (isDue(progress.dueAt) ? tr("Ready for a check") : tr("Check {0}", relativeDay(progress.dueAt))) : tr("Completed")) : progress?.status === "in_progress" ? tr("Started") : null;
  return (
    <Link href={lessonHref(lesson.id)} className="group -mx-3 flex gap-4 rounded-md px-3 py-3 transition-colors hover:bg-accent/60">
      <span className="mt-1 flex size-4 shrink-0 items-center justify-center">
        {progress?.status === "completed" ? <Check className="size-4 text-muted-foreground" aria-label={tr("Completed")} /> : showDomain ? <DomainBrick domain={lesson.domain} /> : <span className={progress?.status === "in_progress" ? "size-2 rounded-full bg-foreground" : "size-2 rounded-full border border-muted-foreground/60"} aria-hidden />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 font-medium">
          <span className="truncate">{lesson.title}</span>
          {progress?.bookmarked && <Bookmark className="size-3.5 shrink-0 fill-current text-muted-foreground" aria-label={tr("Bookmarked")} />}
        </span>
        <span className="mt-0.5 line-clamp-2 text-sm text-muted-foreground"><Inline>{lesson.summary}</Inline></span>
      </span>
      <span className="hidden w-32 shrink-0 text-right text-[13px] text-muted-foreground sm:block">
        <span className="block">{tr("{0} min", lesson.minutes)}</span>
        <span className="block">{status ?? (showCategory ? lesson.category : DIFFICULTY_LABEL[lesson.difficulty])}</span>
      </span>
    </Link>
  );
}
