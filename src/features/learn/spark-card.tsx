"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, NotebookPen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SPARKS, type Spark } from "@/data/sparks";
import { useRows } from "@/hooks/use-data";
import { lessonHref } from "@/lib/content";
import { create } from "@/lib/db/repo";

export function SparkCard({ spark, onNext }: { spark: Spark; onNext?: () => void }) {
  const router = useRouter();
  const saved = useRows("notes")?.find((n) => n.tags.includes(`spark:${spark.id}`));
  const save = async () => {
    const note = saved ?? (await create("notes", { title: `${spark.kind}: ${spark.subject}`, body: `> ${spark.text}\n\n`, category: "Discoveries", tags: ["discovery", `spark:${spark.id}`], linkedNoteIds: [], lessonIds: spark.lessonId ? [spark.lessonId] : [], pinned: false }));
    router.push(`/library?tab=notes&note=${encodeURIComponent(note.id)}`);
  };
  return (
    <section className="border-l-2 border-discover pl-5">
      <p className="text-[13px] text-muted-foreground">{spark.kind} · {spark.subject}</p>
      <p className="mt-1.5 font-reading text-lg leading-relaxed">{spark.text}</p>
      <div className="mt-2 -ml-2.5 flex flex-wrap">
        <Button variant="ghost" size="sm" onClick={() => void save()}><NotebookPen />{saved ? "Open your note" : "Save to notes"}</Button>
        {spark.lessonId && <Button asChild variant="ghost" size="sm"><Link href={lessonHref(spark.lessonId)}>Read more<ArrowRight /></Link></Button>}
        {onNext && <Button variant="ghost" size="sm" onClick={onNext}>Another one</Button>}
      </div>
    </section>
  );
}

export const randomSpark = (not?: string) => {
  const list = SPARKS.filter((s) => s.id !== not);
  return list[Math.floor(Math.random() * list.length)];
};
