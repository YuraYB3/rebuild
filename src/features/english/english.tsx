"use client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Page, PageHeader } from "@/components/page";
import { LessonList } from "@/features/learn/lesson-list";
import { Games } from "@/features/practice/games";
import { useParam } from "@/hooks/use-param";
import { lessonsIn } from "@/lib/content";
import { Speaking } from "./speaking";
import { Vocabulary } from "./vocabulary";
import { Writing } from "./writing";
import { tr } from "@/lib/i18n";

const lessons = lessonsIn("english");
const professional = lessons.filter((l) => l.category === "Professional English");
const grammar = lessons.filter((l) => l.category !== "Professional English");

export function EnglishPage() {
  const [tab, setTab] = useParam("tab");
  return (
    <Page>
      <PageHeader title={tr("English")} description={tr("From B1/B2 to confident professional communication. A little of everything, often.")} />
      <Tabs value={tab ?? "vocabulary"} onValueChange={(t) => setTab(t, { word: null, game: null })}>
        <TabsList>
          <TabsTrigger value="vocabulary">{tr("Vocabulary")}</TabsTrigger>
          <TabsTrigger value="games">{tr("Games and tests")}</TabsTrigger>
          <TabsTrigger value="grammar">{tr("Grammar")}</TabsTrigger>
          <TabsTrigger value="professional">{tr("Professional English")}</TabsTrigger>
          <TabsTrigger value="speaking">{tr("Speaking")}</TabsTrigger>
          <TabsTrigger value="writing">{tr("Writing")}</TabsTrigger>
        </TabsList>
        <TabsContent value="vocabulary"><Vocabulary /></TabsContent>
        <TabsContent value="games"><Games /></TabsContent>
        <TabsContent value="grammar"><LessonList lessons={grammar} /></TabsContent>
        <TabsContent value="professional"><LessonList lessons={professional} hideCategories /></TabsContent>
        <TabsContent value="speaking"><Speaking /></TabsContent>
        <TabsContent value="writing"><Writing /></TabsContent>
      </Tabs>
    </Page>
  );
}
