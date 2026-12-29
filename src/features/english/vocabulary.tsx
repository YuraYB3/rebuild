"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Plus, RotateCcw, Search, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectField } from "@/components/ui/select";
import { Empty, Skeleton } from "@/components/page";
import { useRows } from "@/hooks/use-data";
import { useParam } from "@/hooks/use-param";
import { create, patch, remove, restore } from "@/lib/db/repo";
import type { VocabCard } from "@/lib/db/types";
import { relativeDay } from "@/lib/dates";
import { speak } from "@/lib/speech";
import { isDue } from "@/lib/srs";
import { plural } from "@/lib/utils";

const stage = (v: VocabCard) => (!v.firstReviewedAt ? "new" : (v.srs?.stability ?? 0) >= 21 ? "strong" : "learning");
const STAGE = { new: "New", learning: "Learning", strong: "Known well" } as const;

export function Vocabulary() {
  const rows = useRows("vocab");
  const [wordId, setWordId] = useParam("word");
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("all");
  const [status, setStatus] = useState<"all" | keyof typeof STAGE>("all");
  const [sort, setSort] = useState<"topic" | "az" | "due" | "added">("topic");
  const [limit, setLimit] = useState(40);

  const topics = useMemo(() => [...new Set((rows ?? []).map((v) => v.topic).filter(Boolean))].sort(), [rows]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const bare = (t: string) => t.replace(/^to /, "").toLowerCase();
    return (rows ?? [])
      .filter((v) => (!q || [v.term, v.translation, v.definition, v.note].join(" ").toLowerCase().includes(q)) && (topic === "all" || v.topic === topic) && (status === "all" || stage(v) === status))
      .sort((a, b) =>
        sort === "az" ? bare(a.term).localeCompare(bare(b.term))
        : sort === "due" ? (a.dueAt ?? "9").localeCompare(b.dueAt ?? "9")
        : sort === "added" ? b.createdAt.localeCompare(a.createdAt)
        : a.topic.localeCompare(b.topic) || bare(a.term).localeCompare(bare(b.term)));
  }, [rows, query, topic, status, sort]);

  if (!rows) return <Skeleton className="h-64" />;
  const due = rows.filter((v) => isDue(v.dueAt)).length;
  const count = (s: keyof typeof STAGE) => rows.filter((v) => stage(v) === s).length;
  const selected = wordId === "new" ? "new" : rows.find((v) => v.id === wordId);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">
          {plural(rows.length, "word")}: {count("strong")} known well, {count("learning")} in progress, {count("new")} new
        </p>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setWordId("new")}><Plus />Add word</Button>
          <Button asChild><Link href="/review?deck=vocab"><RotateCcw />{due ? `Review ${due}` : "Learn new words"}</Link></Button>
        </div>
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative min-w-52 flex-1">
          <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Find a word or translation" aria-label="Find a word" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <SelectField label="Topic" className="max-w-52" value={topic} onChange={setTopic} options={[{ value: "all", label: "All topics" }, ...topics.map((t) => ({ value: t, label: t }))]} />
        <SelectField label="Status" value={status} onChange={setStatus} options={[{ value: "all", label: "Any status" }, ...(Object.keys(STAGE) as (keyof typeof STAGE)[]).map((s) => ({ value: s, label: STAGE[s] }))]} />
        <SelectField label="Sort by" value={sort} onChange={setSort} options={[{ value: "topic", label: "By topic" }, { value: "az", label: "A to Z" }, { value: "due", label: "Next review" }, { value: "added", label: "Newest first" }]} />
      </div>
      {shown.length === 0 ? (
        <Empty title="No words match" action={<Button variant="outline" onClick={() => { setQuery(""); setTopic("all"); setStatus("all"); }}>Clear filters</Button>} />
      ) : (
        <ul className="divide-y divide-border/60">
          {shown.slice(0, limit).map((v) => (
            <li key={v.id} className="flex items-center gap-2">
              <button onClick={() => setWordId(v.id)} className="-ml-3 grid min-w-0 flex-1 gap-x-6 rounded-md px-3 py-2.5 text-left hover:bg-accent/60 sm:grid-cols-[13rem_minmax(0,1fr)_7rem] sm:items-baseline">
                <span><span className="font-medium">{v.term}</span><span className="block text-[13px] text-muted-foreground">{v.translation}</span></span>
                <span className="line-clamp-2 text-sm text-muted-foreground">{v.definition}</span>
                <span className="hidden text-right text-[13px] text-muted-foreground sm:block">{v.dueAt ? relativeDay(v.dueAt) : "New"}</span>
              </button>
              <Button variant="ghost" size="icon-sm" aria-label={`Hear “${v.term}”`} onClick={() => speak(v.term)}><Volume2 /></Button>
            </li>
          ))}
        </ul>
      )}
      {shown.length > limit && <Button variant="outline" className="mt-4 w-full" onClick={() => setLimit(limit + 60)}>Show more ({shown.length - limit} left)</Button>}
      <Dialog open={!!selected} onOpenChange={(o) => !o && setWordId(null)}>
        {selected && <WordForm key={selected === "new" ? "new" : selected.id} word={selected === "new" ? null : selected} topics={topics} close={() => setWordId(null)} />}
      </Dialog>
    </div>
  );
}

function WordForm({ word, topics, close }: { word: VocabCard | null; topics: string[]; close: () => void }) {
  const [form, setForm] = useState({ term: word?.term ?? "", translation: word?.translation ?? "", definition: word?.definition ?? "", example: word?.example ?? "", topic: word?.topic ?? "", note: word?.note ?? "" });
  const field = (key: keyof typeof form) => ({ id: `word-${key}`, value: form[key], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [key]: e.target.value }) });
  const save = async () => {
    const fields = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()])) as typeof form;
    if (!fields.term) return;
    if (word) await patch("vocab", word.id, fields);
    else await create("vocab", { ...fields, srs: null, dueAt: null, firstReviewedAt: null });
    toast.success(word ? "Saved" : `“${fields.term}” added`);
    close();
  };
  const del = async () => {
    if (!word) return;
    await remove("vocab", word.id);
    close();
    toast(`“${word.term}” deleted`, { action: { label: "Undo", onClick: () => void restore("vocab", word.id) } });
  };
  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{word ? word.term : "Add a word"}</DialogTitle>
        <DialogDescription>{word?.dueAt ? `Next review ${relativeDay(word.dueAt)}` : "New words join your next review."}</DialogDescription>
      </DialogHeader>
      <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1.5"><Label htmlFor="word-term">Word or phrase</Label><Input required {...field("term")} /></div>
          <div className="grid gap-1.5"><Label htmlFor="word-translation">Translation</Label><Input {...field("translation")} /></div>
        </div>
        <div className="grid gap-1.5"><Label htmlFor="word-definition">Definition</Label><Textarea rows={2} className="min-h-14" {...field("definition")} /></div>
        <div className="grid gap-1.5"><Label htmlFor="word-example">Example sentence</Label><Textarea rows={2} className="min-h-14" {...field("example")} /></div>
        <div className="grid gap-1.5"><Label htmlFor="word-note">My note</Label><Textarea rows={2} className="min-h-14" placeholder="A true sentence about you is the easiest to remember." {...field("note")} /></div>
        <div className="grid gap-1.5"><Label htmlFor="word-topic">Topic</Label><Input list="topics" {...field("topic")} /><datalist id="topics">{topics.map((t) => <option key={t} value={t} />)}</datalist></div>
        <DialogFooter className="sm:justify-between">
          {word ? <Button variant="ghost" onClick={() => void del()}>Delete</Button> : <span />}
          <Button type="submit" disabled={!form.term.trim()}>{word ? "Save" : "Add word"}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
