"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Dices } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Page, PageHeader, SectionTitle } from "@/components/page";
import { useProgressMap } from "@/hooks/use-data";
import { useParam } from "@/hooks/use-param";
import { Inline } from "@/features/lesson/inline";
import { SPARKS } from "@/data/sparks";
import { getLesson, lessonHref, lessonsIn, type LessonMeta } from "@/lib/content";
import type { LessonProgress } from "@/lib/db/types";
import { cn } from "@/lib/utils";
import { LessonList } from "./lesson-list";
import { randomSpark, SparkCard } from "./spark-card";
import { tr } from "@/lib/i18n";

const lessons = lessonsIn("discover");
const subjects = [...new Set(lessons.map((l) => l.category))].sort();

/** Prefers a subject that hasn't been opened at all, then an unread topic, then anything. */
export function randomDiscovery(progress: Map<string, LessonProgress>, not?: string): LessonMeta {
  const touched = (l: LessonMeta) => (progress.get(l.id)?.status ?? "untouched") !== "untouched";
  const seen = new Set(lessons.filter(touched).map((l) => l.category));
  const others = lessons.filter((l) => l.id !== not);
  const pool = [others.filter((l) => !seen.has(l.category)), others.filter((l) => !touched(l)), others].find((p) => p.length)!;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function DiscoverPage() {
  const progress = useProgressMap();
  const [random, setRandom] = useParam("random");
  const found = getLesson(random ?? "");
  const [spark, setSpark] = useState(SPARKS[0]);
  const explored = useMemo(() => new Set(lessons.filter((l) => (progress?.get(l.id)?.status ?? "untouched") !== "untouched").map((l) => l.category)), [progress]);
  const roll = () => progress && setRandom(randomDiscovery(progress, found?.id).id);

  // The app shortcut and the command menu open /discover?random=1.
  useEffect(() => {
    if (random === "1" && progress) window.history.replaceState(null, "", `/discover?random=${randomDiscovery(progress).id}`);
  }, [random, progress]);

  return (
    <Page>
      <PageHeader title={tr("Discover")} description={tr("No goals here. Follow whatever makes you say “wait, really?”")}>
        <Button onClick={roll} disabled={!progress}><Dices />{tr("Random discovery")}</Button>
      </PageHeader>
      <SparkCard spark={spark} onNext={() => setSpark(randomSpark(spark.id))} />
      <section className="mb-12 mt-10">
        <SectionTitle action={<span className="text-[13px] text-muted-foreground">{tr("{0} of {1} explored", explored.size, subjects.length)}</span>}>{tr("Map of subjects")}</SectionTitle>
        <ul className="flex flex-wrap gap-1.5">
          {subjects.map((s) => {
            const first = lessons.find((l) => l.category === s && (progress?.get(l.id)?.status ?? "untouched") === "untouched") ?? lessons.find((l) => l.category === s)!;
            return (
              <li key={s}>
                <Link href={lessonHref(first.id)} title={first.title} className={cn("inline-flex h-8 items-center rounded-md border px-3 text-sm transition-colors hover:bg-accent", explored.has(s) ? "border-discover/50 bg-discover/12" : "border-dashed text-muted-foreground")}>
                  {s}{explored.has(s) && <span className="sr-only">{" "}{tr("(explored)")}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
      <LessonList lessons={lessons} />

      <Dialog open={!!found} onOpenChange={(o) => !o && setRandom(null)}>
        {found && (
          <DialogContent>
            <DialogHeader>
              <DialogDescription>{found.category} · {tr("{0} min", found.minutes)}{!explored.has(found.category) && tr(" · new to you")}</DialogDescription>
              <DialogTitle className="text-2xl">{found.title}</DialogTitle>
            </DialogHeader>
            <p className="font-reading text-lg leading-relaxed text-muted-foreground"><Inline>{found.summary}</Inline></p>
            <DialogFooter>
              <Button variant="ghost" onClick={roll}><Dices />{tr("Something else")}</Button>
              <Button asChild><Link href={lessonHref(found.id)}>{tr("Read it")}<ArrowRight /></Link></Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </Page>
  );
}
