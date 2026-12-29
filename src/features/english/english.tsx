"use client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Page, PageHeader } from "@/components/page";
import { LessonList } from "@/features/learn/lesson-list";
import { useParam } from "@/hooks/use-param";
import { lessonsIn } from "@/lib/content";
import { Speaking } from "./speaking";
import { Vocabulary } from "./vocabulary";
import { Writing } from "./writing";

const lessons = lessonsIn("english");
const professional = lessons.filter((l) => l.category === "Professional English");
const grammar = lessons.filter((l) => l.category !== "Professional English");

export function EnglishPage() {
  const [tab, setTab] = useParam("tab");
  return (
    <Page>
      <PageHeader title="English" description="From B1/B2 to confident professional communication. A little of everything, often." />
      <Tabs value={tab ?? "vocabulary"} onValueChange={(t) => setTab(t, { word: null })}>
        <TabsList>
          <TabsTrigger value="vocabulary">Vocabulary</TabsTrigger>
          <TabsTrigger value="grammar">Grammar</TabsTrigger>
          <TabsTrigger value="professional">Professional English</TabsTrigger>
          <TabsTrigger value="speaking">Speaking</TabsTrigger>
          <TabsTrigger value="writing">Writing</TabsTrigger>
        </TabsList>
        <TabsContent value="vocabulary"><Vocabulary /></TabsContent>
        <TabsContent value="grammar"><LessonList lessons={grammar} /></TabsContent>
        <TabsContent value="professional"><LessonList lessons={professional} hideCategories /></TabsContent>
        <TabsContent value="speaking"><Speaking /></TabsContent>
        <TabsContent value="writing"><Writing /></TabsContent>
      </Tabs>
    </Page>
  );
}
