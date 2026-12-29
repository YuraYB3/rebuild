"use client";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DomainTag } from "@/components/domain";
import { Empty, Page, PageHeader } from "@/components/page";
import { LessonRow } from "@/features/learn/lesson-row";
import { Notes } from "@/features/notes/notes";
import { useRows } from "@/hooks/use-data";
import { useParam } from "@/hooks/use-param";
import { getLesson, lessonHref } from "@/lib/content";
import { remove, restore } from "@/lib/db/repo";
import { MediaLibrary } from "./media";

export function LibraryPage() {
  const [tab, setTab] = useParam("tab");
  return (
    <Page>
      <PageHeader title="Library" description="What you read, watch and hear, and what you make of it." />
      <Tabs value={tab ?? "media"} onValueChange={(t) => setTab(t, { note: null, entry: null })}>
        <TabsList>
          <TabsTrigger value="media">Books &amp; media</TabsTrigger>
          <TabsTrigger value="notes">Notes</TabsTrigger>
          <TabsTrigger value="highlights">Highlights</TabsTrigger>
          <TabsTrigger value="bookmarks">Bookmarks</TabsTrigger>
        </TabsList>
        <TabsContent value="media"><MediaLibrary /></TabsContent>
        <TabsContent value="notes"><Notes /></TabsContent>
        <TabsContent value="highlights"><HighlightList /></TabsContent>
        <TabsContent value="bookmarks"><Bookmarks /></TabsContent>
      </Tabs>
    </Page>
  );
}

function HighlightList() {
  const rows = useRows("highlights")?.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (!rows) return null;
  if (!rows.length) return <Empty title="No highlights yet" action={<Button asChild variant="outline"><Link href="/learn">Open a lesson</Link></Button>}>Select text in any lesson and choose “Highlight”.</Empty>;
  return (
    <ul className="max-w-3xl divide-y">
      {rows.map((h) => {
        const l = getLesson(h.lessonId);
        return (
          <li key={h.id} className="flex gap-4 py-5">
            <div className="flex-1">
              <blockquote className="border-l-2 border-discover/60 pl-4 font-reading text-lg leading-relaxed">{h.quote}</blockquote>
              {l && <Link href={lessonHref(l.id)} className="mt-2 inline-flex flex-wrap items-center gap-x-3 pl-4 text-[13px] text-muted-foreground hover:text-foreground"><DomainTag domain={l.domain} />{l.title}</Link>}
            </div>
            <Button variant="ghost" size="icon-sm" aria-label="Remove highlight" onClick={() => void remove("highlights", h.id).then(() => toast("Highlight removed", { action: { label: "Undo", onClick: () => void restore("highlights", h.id) } }))}><Trash2 /></Button>
          </li>
        );
      })}
    </ul>
  );
}

function Bookmarks() {
  const rows = useRows("lessonProgress")?.filter((p) => p.bookmarked);
  if (!rows) return null;
  if (!rows.length) return <Empty title="No bookmarks yet" action={<Button asChild variant="outline"><Link href="/learn">Browse lessons</Link></Button>}>Bookmark a lesson to keep it here. Bookmarked lessons also come up earlier in your daily plan.</Empty>;
  return <div className="divide-y divide-border/60">{rows.map((p) => { const l = getLesson(p.id); return l && <LessonRow key={p.id} lesson={l} progress={p} showDomain showCategory />; })}</div>;
}
