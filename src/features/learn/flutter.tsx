"use client";
import Link from "next/link";
import { useMemo } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Empty, Page, PageHeader } from "@/components/page";
import { useProgressMap } from "@/hooks/use-data";
import { useParam } from "@/hooks/use-param";
import { lessonsIn } from "@/lib/content";
import { isDue } from "@/lib/srs";
import { FLUTTER_BANK } from "@/features/practice/banks";
import { Interview } from "@/features/practice/interview";
import { Test } from "@/features/practice/test";
import { LessonList } from "./lesson-list";
import { LessonRow } from "./lesson-row";
import { tr } from "@/lib/i18n";

const lessons = lessonsIn("flutter");

export function FlutterPage() {
  const progress = useProgressMap();
  const [tab, setTab] = useParam("tab");
  const refresh = useMemo(() => lessons.filter((l) => progress?.get(l.id)?.status === "completed").sort((a, b) => (progress?.get(a.id)?.dueAt ?? "").localeCompare(progress?.get(b.id)?.dueAt ?? "")), [progress]);
  const fresh = lessons.filter((l) => !refresh.includes(l));
  const due = refresh.filter((l) => isDue(progress?.get(l.id)?.dueAt ?? null)).length;
  return (
    <Page>
      <PageHeader title={tr("Flutter & software")} description={tr("For someone who already ships apps. New ground is what you haven't studied yet. Refresh keeps what you know from going quiet.")} />
      <Tabs value={tab ?? "new"} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="new">{tr("New ground ({0})", fresh.length)}</TabsTrigger>
          <TabsTrigger value="refresh">{tr("Refresh ({0})", refresh.length)}</TabsTrigger>
          <TabsTrigger value="test">{tr("Test")}</TabsTrigger>
          <TabsTrigger value="interview">{tr("Interview")}</TabsTrigger>
        </TabsList>
        <TabsContent value="new">
          <p className="mb-5 max-w-2xl text-sm text-muted-foreground">{tr("Know a topic already? Open it and choose “I already know this”. It moves to Refresh, and you get a quick check instead of a lesson.")}</p>
          <LessonList lessons={fresh} />
        </TabsContent>
        <TabsContent value="refresh">
          {refresh.length ? (
            <>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-muted-foreground">{due ? tr("{0} ready for a check. Two questions each, about a minute.", due) : tr("Nothing is due. Your memory is doing fine without help.")}</p>
                {due > 0 && <Button asChild><Link href="/review?deck=lessons"><RotateCcw />{tr("Refresh now")}</Link></Button>}
              </div>
              <div className="divide-y divide-border/60">{refresh.map((l) => <LessonRow key={l.id} lesson={l} progress={progress?.get(l.id)} showCategory />)}</div>
            </>
          ) : (
            <Empty title={tr("Nothing to refresh yet")}>{tr("Concepts come here once you've completed a lesson, or marked it as known.")}</Empty>
          )}
        </TabsContent>
        <TabsContent value="test"><Test bank="flutter" title="Flutter test" domain="flutter" questions={FLUTTER_BANK} intro={tr("What does this print, why does it rebuild, where is the mistake. For someone who works with Flutter every day.")} /></TabsContent>
        <TabsContent value="interview"><Interview /></TabsContent>
      </Tabs>
    </Page>
  );
}
