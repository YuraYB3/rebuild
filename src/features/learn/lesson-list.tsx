"use client";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Empty, Skeleton } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SelectField } from "@/components/ui/select";
import { useProgressMap } from "@/hooks/use-data";
import { DIFFICULTY_LABEL, type Difficulty, type LessonMeta } from "@/lib/content";
import { LessonRow } from "./lesson-row";
import { tr } from "@/lib/i18n";

type Sort = "order" | "short" | "easy" | "recent" | "title";
const LEVEL: Record<Difficulty, number> = { intro: 0, intermediate: 1, advanced: 2 };

/** Lessons with search, filters and sorting. Grouped by category while the order is the library's own. */
export function LessonList({ lessons, showDomain, hideCategories }: { lessons: LessonMeta[]; showDomain?: boolean; hideCategories?: boolean }) {
  const progress = useProgressMap();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [difficulty, setDifficulty] = useState<Difficulty | "all">("all");
  const [status, setStatus] = useState<"all" | "untouched" | "in_progress" | "completed" | "bookmarked">("all");
  const [sort, setSort] = useState<Sort>("order");
  const categories = useMemo(() => [...new Set(lessons.map((l) => l.category))], [lessons]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = lessons.filter((l) => {
      const p = progress?.get(l.id);
      return (
        (!q || `${l.title} ${l.summary} ${l.category}`.toLowerCase().includes(q)) &&
        (category === "all" || l.category === category) &&
        (difficulty === "all" || l.difficulty === difficulty) &&
        (status === "all" || (status === "bookmarked" ? !!p?.bookmarked : (p?.status ?? "untouched") === status))
      );
    });
    const by: Record<Sort, (a: LessonMeta, b: LessonMeta) => number> = {
      order: () => 0,
      short: (a, b) => a.minutes - b.minutes,
      easy: (a, b) => LEVEL[a.difficulty] - LEVEL[b.difficulty],
      recent: (a, b) => (progress?.get(b.id)?.openedAt ?? "").localeCompare(progress?.get(a.id)?.openedAt ?? ""),
      title: (a, b) => a.title.localeCompare(b.title),
    };
    return list.sort(by[sort]);
  }, [lessons, progress, query, category, difficulty, status, sort]);

  if (!progress) return <div className="space-y-3">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-14" />)}</div>;

  const grouped = sort === "order" && !hideCategories;
  const groups = grouped ? categories.map((c) => [c, shown.filter((l) => l.category === c)] as const).filter(([, l]) => l.length) : ([["", shown]] as const);
  const reset = () => { setQuery(""); setCategory("all"); setDifficulty("all"); setStatus("all"); };

  return (
    <div>
      <div className="mb-6 flex flex-wrap gap-2">
        <div className="relative min-w-52 flex-1">
          <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tr("Filter lessons")} aria-label={tr("Filter lessons")} className="pl-9" />
        </div>
        {categories.length > 1 && <SelectField label={tr("Category")} className="max-w-52" value={category} onChange={setCategory} options={[{ value: "all", label: tr("All categories") }, ...categories.map((c) => ({ value: c, label: c }))]} />}
        <SelectField label={tr("Difficulty")} value={difficulty} onChange={setDifficulty} options={[{ value: "all", label: tr("Any level") }, ...(Object.keys(DIFFICULTY_LABEL) as Difficulty[]).map((d) => ({ value: d, label: DIFFICULTY_LABEL[d] }))]} />
        <SelectField label={tr("Status")} value={status} onChange={setStatus} options={[{ value: "all", label: tr("Any status") }, { value: "untouched", label: tr("Not started") }, { value: "in_progress", label: tr("Started") }, { value: "completed", label: tr("Completed") }, { value: "bookmarked", label: tr("Bookmarked") }]} />
        <SelectField label={tr("Sort by")} value={sort} onChange={setSort} options={[{ value: "order", label: tr("Suggested order") }, { value: "short", label: tr("Shortest first") }, { value: "easy", label: tr("Easiest first") }, { value: "recent", label: tr("Recently opened") }, { value: "title", label: tr("Title") }]} />
      </div>
      {shown.length === 0 ? (
        <Empty title={tr("No lessons match")} action={<Button variant="outline" onClick={reset}>{tr("Clear filters")}</Button>}>{tr("Try a wider level or status.")}</Empty>
      ) : (
        <div className="space-y-8">
          {groups.map(([name, list]) => (
            <section key={name}>
              {name && <h2 className="mb-1 text-[13px] font-medium text-muted-foreground">{name}</h2>}
              <div className="divide-y divide-border/60">{list.map((l) => <LessonRow key={l.id} lesson={l} progress={progress.get(l.id)} showDomain={showDomain} showCategory={!grouped} />)}</div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
