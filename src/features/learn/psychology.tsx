"use client";
import { Page, PageHeader } from "@/components/page";
import { lessonsIn } from "@/lib/content";
import { LessonList } from "./lesson-list";
import { tr } from "@/lib/i18n";

export function PsychologyPage() {
  return (
    <Page>
      <PageHeader title={tr("Psychology")} description={tr("What research says about minds and behaviour, including where famous studies didn't hold up.")} />
      <LessonList lessons={lessonsIn("psychology")} />
      <p className="mt-12 border-t pt-5 text-sm text-muted-foreground">{tr("This is a place to learn, not a substitute for treatment. If things are hard for a longer time, a doctor or psychotherapist is the right person to talk to.")}</p>
    </Page>
  );
}
