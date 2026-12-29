"use client";
import { useMemo, useState } from "react";
import { BookOpen, Clapperboard, Film, Newspaper, Plus, Podcast, Search, Star, Video, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { LessonPicker } from "@/components/lesson-picker";
import { Empty, Skeleton } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Segmented } from "@/components/ui/segmented";
import { SelectField } from "@/components/ui/select";
import { useRows } from "@/hooks/use-data";
import { useParam } from "@/hooks/use-param";
import { create, patch, remove, restore } from "@/lib/db/repo";
import type { MediaEntry, MediaKind, MediaStatus } from "@/lib/db/types";
import { cn } from "@/lib/utils";

export const KINDS: Record<MediaKind, { label: string; plural: string; icon: LucideIcon }> = {
  book: { label: "Book", plural: "Books", icon: BookOpen },
  podcast: { label: "Podcast", plural: "Podcasts", icon: Podcast },
  documentary: { label: "Documentary", plural: "Documentaries", icon: Clapperboard },
  film: { label: "Film", plural: "Films", icon: Film },
  video: { label: "Educational video", plural: "Educational videos", icon: Video },
  article: { label: "Article", plural: "Articles", icon: Newspaper },
};
export const STATUS: Record<MediaStatus, string> = { want: "Want to explore", in_progress: "In progress", completed: "Completed" };
const STATUS_ORDER: MediaStatus[] = ["in_progress", "want", "completed"];

function Stars({ value, onChange }: { value: number | null; onChange?: (v: number | null) => void }) {
  return (
    <span className="inline-flex" role={onChange ? "group" : "img"} aria-label={value ? `${value} of 5 stars` : "Not rated"}>
      {[1, 2, 3, 4, 5].map((n) => {
        const star = <Star className={cn(onChange ? "size-5" : "size-3.5", (value ?? 0) >= n ? "fill-discover text-discover" : "text-muted-foreground/50")} />;
        return onChange ? <button key={n} type="button" aria-label={`${n} of 5 stars`} aria-pressed={value === n} className="p-1 first:-ml-1" onClick={() => onChange(value === n ? null : n)}>{star}</button> : <span key={n}>{star}</span>;
      })}
    </span>
  );
}

export function MediaLibrary() {
  const rows = useRows("media");
  const [entry, setEntry] = useParam("entry");
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<MediaKind | "all">("all");
  const [status, setStatus] = useState<MediaStatus | "all">("all");
  const [sort, setSort] = useState<"status" | "title" | "rating" | "added">("status");
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (rows ?? [])
      .filter((m) => (!q || [m.title, m.creator, m.category, m.notes].join(" ").toLowerCase().includes(q)) && (kind === "all" || m.kind === kind) && (status === "all" || m.status === status))
      .sort((a, b) =>
        sort === "title" ? a.title.localeCompare(b.title)
        : sort === "rating" ? (b.rating ?? 0) - (a.rating ?? 0)
        : sort === "added" ? b.createdAt.localeCompare(a.createdAt)
        : STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status) || a.title.localeCompare(b.title));
  }, [rows, query, kind, status, sort]);
  if (!rows) return <Skeleton className="h-64" />;
  const selected = entry === "new" ? "new" : rows.find((m) => m.id === entry);

  return (
    <div>
      <div className="mb-5 flex flex-wrap gap-2">
        <div className="relative min-w-52 flex-1"><Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" /><Input className="pl-9" placeholder="Find a title or author" aria-label="Find in library" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
        <SelectField label="Kind" value={kind} onChange={setKind} options={[{ value: "all", label: "All kinds" }, ...(Object.keys(KINDS) as MediaKind[]).map((k) => ({ value: k, label: KINDS[k].plural }))]} />
        <SelectField label="Status" value={status} onChange={setStatus} options={[{ value: "all", label: "Any status" }, ...STATUS_ORDER.map((s) => ({ value: s, label: STATUS[s] }))]} />
        <SelectField label="Sort by" value={sort} onChange={setSort} options={[{ value: "status", label: "In progress first" }, { value: "title", label: "Title" }, { value: "rating", label: "Highest rated" }, { value: "added", label: "Newest first" }]} />
        <Button onClick={() => setEntry("new")}><Plus />Add</Button>
      </div>
      {!shown.length ? (
        <Empty title={rows.length ? "Nothing matches" : "Your shelf is empty"} action={<Button variant="outline" onClick={() => setEntry("new")}>Add something</Button>} />
      ) : (
        <ul className="divide-y divide-border/60">
          {shown.map((m) => {
            const { icon: Icon, label } = KINDS[m.kind];
            return (
              <li key={m.id}>
                <button onClick={() => setEntry(m.id)} className="-mx-3 flex w-[calc(100%+1.5rem)] gap-4 rounded-md px-3 py-3 text-left hover:bg-accent/60">
                  <Icon className="mt-0.5 size-[18px] shrink-0 text-muted-foreground" aria-label={label} />
                  <span className="min-w-0 flex-1"><span className="block font-medium">{m.title}</span><span className="block text-sm text-muted-foreground">{m.creator}{m.category && ` · ${m.category}`}</span></span>
                  <span className="shrink-0 text-right text-[13px] text-muted-foreground">{STATUS[m.status]}<span className="block">{m.rating && <Stars value={m.rating} />}</span></span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <Dialog open={!!selected} onOpenChange={(o) => !o && setEntry(null)}>
        {selected && <MediaForm key={selected === "new" ? "new" : selected.id} entry={selected === "new" ? null : selected} close={() => setEntry(null)} />}
      </Dialog>
    </div>
  );
}

type Form = Pick<MediaEntry, "kind" | "title" | "creator" | "category" | "status" | "rating" | "review" | "notes" | "takeaways" | "url" | "lessonIds">;
const EMPTY: Form = { kind: "book", title: "", creator: "", category: "", status: "want", rating: null, review: "", notes: "", takeaways: "", url: "", lessonIds: [] };

function MediaForm({ entry, close }: { entry: MediaEntry | null; close: () => void }) {
  const [form, setForm] = useState<Form>(entry ?? EMPTY);
  const set = (c: Partial<Form>) => setForm((f) => ({ ...f, ...c }));
  const text = (key: "title" | "creator" | "category" | "url" | "review" | "notes" | "takeaways") => ({ id: `media-${key}`, value: form[key], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set({ [key]: e.target.value }) });
  const save = async () => {
    const { kind, creator, category, status, rating, review, notes, takeaways, lessonIds } = form;
    const title = form.title.trim();
    if (!title) return;
    const url = form.url.trim() && !/^https?:\/\//i.test(form.url.trim()) ? `https://${form.url.trim()}` : form.url.trim();
    const fields: Form = { kind, title, creator: creator.trim(), category: category.trim(), status, rating, review, notes, takeaways, url, lessonIds };
    if (entry) await patch("media", entry.id, fields);
    else await create("media", fields);
    toast.success(entry ? "Saved" : `“${title}” added`);
    close();
  };
  const del = async () => {
    if (!entry) return;
    await remove("media", entry.id);
    close();
    toast(`“${entry.title}” deleted`, { action: { label: "Undo", onClick: () => void restore("media", entry.id) } });
  };
  return (
    <DialogContent className="max-w-2xl">
      <DialogHeader>
        <DialogTitle>{entry ? entry.title : "Add to your library"}</DialogTitle>
        <DialogDescription>{entry ? entry.creator : "A book, film, podcast, or anything else worth your time."}</DialogDescription>
      </DialogHeader>
      <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <Segmented<MediaStatus> label="Status" value={form.status} onChange={(status) => set({ status })} options={(["want", "in_progress", "completed"] as const).map((s) => ({ value: s, label: STATUS[s] }))} />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1.5"><Label htmlFor="media-title">Title</Label><Input required {...text("title")} /></div>
          <div className="grid gap-1.5"><Label htmlFor="media-creator">Author or creator</Label><Input {...text("creator")} /></div>
          <div className="grid gap-1.5"><Label htmlFor="media-kind">Kind</Label><SelectField id="media-kind" value={form.kind} onChange={(kind) => set({ kind })} options={(Object.keys(KINDS) as MediaKind[]).map((k) => ({ value: k, label: KINDS[k].label }))} /></div>
          <div className="grid gap-1.5"><Label htmlFor="media-category">Category</Label><Input {...text("category")} /></div>
        </div>
        <div className="grid gap-1"><span className="text-[13px] font-medium">Rating</span><Stars value={form.rating} onChange={(rating) => set({ rating })} /></div>
        <div className="grid gap-1.5"><Label htmlFor="media-notes">Notes</Label><Textarea {...text("notes")} /></div>
        <div className="grid gap-1.5"><Label htmlFor="media-takeaways">Key takeaways</Label><Textarea placeholder="What do you want to remember in a year?" {...text("takeaways")} /></div>
        <div className="grid gap-1.5"><Label htmlFor="media-review">Personal review</Label><Textarea {...text("review")} /></div>
        <div className="grid gap-1.5"><Label htmlFor="media-url">Link</Label><Input inputMode="url" placeholder="https://" {...text("url")} />{entry?.url && <a className="text-[13px] text-muted-foreground underline underline-offset-4 hover:text-foreground" href={entry.url} target="_blank" rel="noreferrer">Open link</a>}</div>
        <div className="grid gap-1.5"><span className="text-[13px] font-medium">Related lessons</span><LessonPicker value={form.lessonIds} onChange={(lessonIds) => set({ lessonIds })} /></div>
        <DialogFooter className="sm:justify-between">
          {entry ? <Button variant="ghost" onClick={() => void del()}>Delete</Button> : <span />}
          <Button type="submit" disabled={!form.title.trim()}>{entry ? "Save" : "Add"}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
