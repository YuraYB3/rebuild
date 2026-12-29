"use client";
import Link from "next/link";
import { Progress } from "@/components/ui/progress";
import { Page, PageHeader } from "@/components/page";
import { useProgressMap } from "@/hooks/use-data";
import { LESSONS, lessonsIn } from "@/lib/content";
import { DOMAIN_META, DOMAINS } from "@/lib/domains";
import { LessonList } from "./lesson-list";
import { tr } from "@/lib/i18n";

export function LearningHub() {
  const progress = useProgressMap();
  return (
    <Page>
      <PageHeader title={tr("Learning Hub")} description={tr("Four areas, one library. Read in any order: nothing is locked.")} />
      <div className="mb-12 grid gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-2">
        {DOMAINS.map((d) => {
          const m = DOMAIN_META[d];
          const list = lessonsIn(d);
          const done = list.filter((l) => progress?.get(l.id)?.status === "completed").length;
          return (
            <Link key={d} href={m.href} className="group bg-card p-5 transition-colors hover:bg-accent">
              <span className="flex items-center gap-2.5"><m.icon className="size-[18px]" style={{ color: m.color }} /><span className="font-semibold">{m.label}</span></span>
              <span className="mt-1.5 block text-sm text-muted-foreground">{m.blurb}</span>
              <span className="mt-4 flex items-center gap-3 text-[13px] text-muted-foreground"><Progress label={tr("{0} progress", m.label)} value={(done / list.length) * 100} color={m.color} /><span className="whitespace-nowrap">{tr("{0} of {1}", done, list.length)}</span></span>
            </Link>
          );
        })}
      </div>
      <LessonList lessons={LESSONS} showDomain hideCategories />
    </Page>
  );
}
