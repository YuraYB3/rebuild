"use client";
import { useMemo, useState } from "react";
import { ArrowLeft, Pin, Plus, Search, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { LessonPicker, LinkPicker } from "@/components/lesson-picker";
import { UserMarkdown } from "@/components/markdown";
import { Empty, Skeleton } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { SelectField } from "@/components/ui/select";
import { useAutosave } from "@/hooks/use-autosave";
import { useRows } from "@/hooks/use-data";
import { useParam } from "@/hooks/use-param";
import { create, patch, remove, restore } from "@/lib/db/repo";
import type { Note } from "@/lib/db/types";
import { cn } from "@/lib/utils";

const EDITED = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
const visibleTags = (n: Note) => n.tags.filter((t) => !t.startsWith("spark:"));
const noteHref = (id: string) => `/library?tab=notes&note=${encodeURIComponent(id)}`;

export function Notes() {
  const notes = useRows("notes");
  const [noteId, setNoteId] = useParam("note");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [tag, setTag] = useState("all");
  const [sort, setSort] = useState<"edited" | "title" | "created">("edited");
  const categories = useMemo(() => [...new Set((notes ?? []).map((n) => n.category).filter(Boolean))].sort(), [notes]);
  const tags = useMemo(() => [...new Set((notes ?? []).flatMap(visibleTags))].sort(), [notes]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (notes ?? [])
      .filter((n) => (!q || [n.title, n.body, n.category, ...n.tags].join(" ").toLowerCase().includes(q)) && (category === "all" || n.category === category) && (tag === "all" || n.tags.includes(tag)))
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || (sort === "title" ? a.title.localeCompare(b.title) : sort === "created" ? b.createdAt.localeCompare(a.createdAt) : b.updatedAt.localeCompare(a.updatedAt)));
  }, [notes, query, category, tag, sort]);

  if (!notes) return <Skeleton className="h-64" />;
  const selected = notes.find((n) => n.id === noteId);
  const add = async () => {
    const n = await create("notes", { title: "", body: "", category: category === "all" ? "Ideas" : category, tags: tag === "all" ? [] : [tag], linkedNoteIds: [], lessonIds: [], pinned: false });
    setNoteId(n.id);
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <div className={cn(selected && "hidden lg:block")}>
        <div className="mb-2 flex gap-2">
          <div className="relative flex-1"><Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" /><Input className="pl-9" placeholder="Find notes" aria-label="Find notes" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
          <Button size="icon" aria-label="New note" onClick={() => void add()}><Plus /></Button>
        </div>
        <div className="mb-3 grid grid-cols-3 gap-2">
          <SelectField label="Category" className="px-2 text-[13px]" value={category} onChange={setCategory} options={[{ value: "all", label: "Category" }, ...categories.map((c) => ({ value: c, label: c }))]} />
          <SelectField label="Tag" className="px-2 text-[13px]" value={tag} onChange={setTag} options={[{ value: "all", label: "Tag" }, ...tags.map((t) => ({ value: t, label: `#${t}` }))]} />
          <SelectField label="Sort by" className="px-2 text-[13px]" value={sort} onChange={setSort} options={[{ value: "edited", label: "Edited" }, { value: "created", label: "Created" }, { value: "title", label: "Title" }]} />
        </div>
        <ul className="-mx-2 max-h-[70dvh] overflow-y-auto">
          {shown.map((n) => (
            <li key={n.id}>
              <button onClick={() => setNoteId(n.id)} aria-current={n.id === noteId ? "true" : undefined} className={cn("w-full rounded-md px-2 py-2 text-left hover:bg-accent/60", n.id === noteId && "bg-accent")}>
                <span className="flex items-center gap-1.5 text-sm font-medium"><span className="truncate">{n.title || "Untitled"}</span>{n.pinned && <Pin className="size-3 shrink-0 text-muted-foreground" aria-label="Pinned" />}</span>
                <span className="block truncate text-[13px] text-muted-foreground">{n.updatedAt > "1971" ? `${EDITED.format(new Date(n.updatedAt))} · ` : ""}{n.body.replace(/[#>*_`[\]-]/g, "").trim().slice(0, 80) || "Empty"}</span>
              </button>
            </li>
          ))}
          {!shown.length && <li className="px-2 py-6 text-sm text-muted-foreground">No notes match.</li>}
        </ul>
      </div>
      <div className={cn("min-w-0", !selected && "hidden lg:block")}>
        {selected ? <NoteEditor key={selected.id} note={selected} notes={notes} categories={categories} close={() => setNoteId(null)} /> : <Empty title="Choose a note, or write a new one" action={<Button onClick={() => void add()}><Plus />New note</Button>} />}
      </div>
    </div>
  );
}

function NoteEditor({ note, notes, categories, close }: { note: Note; notes: Note[]; categories: string[]; close: () => void }) {
  const [mode, setMode] = useState<"write" | "read">(note.body.trim() ? "read" : "write");
  const title = useAutosave(note.title, (v) => patch("notes", note.id, { title: v }));
  const body = useAutosave(note.body, (v) => patch("notes", note.id, { body: v }));
  const category = useAutosave(note.category, (v) => patch("notes", note.id, { category: v.trim() }));
  const [tagDraft, setTagDraft] = useState("");
  const others = notes.filter((n) => n.id !== note.id);
  const marker = `[[${note.title.trim().toLowerCase()}]]`;
  const backlinks = others.filter((n) => !note.linkedNoteIds.includes(n.id) && (n.linkedNoteIds.includes(note.id) || (note.title.trim() && n.body.toLowerCase().includes(marker))));

  const addTag = () => {
    const tags = tagDraft.split(/[,\s]+/).map((t) => t.replace(/^#/, "").toLowerCase()).filter((t) => t && !note.tags.includes(t));
    if (tags.length) void patch("notes", note.id, { tags: [...note.tags, ...new Set(tags)] });
    setTagDraft("");
  };
  const del = async () => {
    await Promise.all([title.flush(), body.flush(), category.flush()]);
    close();
    await remove("notes", note.id);
    toast("Note deleted", { action: { label: "Undo", onClick: () => void restore("notes", note.id) } });
  };
  /** Task list items can be ticked while reading. */
  const toggleTask = (index: number) => {
    let n = -1;
    body.onChange(body.value.replace(/^(\s*[-*+]\s+)\[([ xX])\]/gm, (whole, lead: string, mark: string) => (++n === index ? `${lead}[${mark === " " ? "x" : " "}]` : whole)));
  };

  return (
    <article>
      <div className="mb-4 flex items-center gap-1">
        <Button variant="ghost" size="sm" className="-ml-2 lg:hidden" onClick={close}><ArrowLeft />Notes</Button>
        <span className="mr-auto pl-1 text-[13px] text-muted-foreground lg:pl-0" aria-live="polite">{title.saving || body.saving ? "Saving…" : "Saved"}</span>
        <Segmented label="View" value={mode} onChange={setMode} options={[{ value: "write", label: "Write" }, { value: "read", label: "Read" }]} />
        <Button variant="ghost" size="icon" aria-pressed={note.pinned} aria-label={note.pinned ? "Unpin" : "Pin"} onClick={() => void patch("notes", note.id, { pinned: !note.pinned })}><Pin className={cn(note.pinned && "fill-current text-foreground")} /></Button>
        <Button variant="ghost" size="icon" aria-label="Delete note" onClick={() => void del()}><Trash2 /></Button>
      </div>
      <input aria-label="Title" className="w-full bg-transparent text-2xl font-semibold tracking-tight outline-none placeholder:text-muted-foreground/60" placeholder="Title" value={title.value} onChange={(e) => title.onChange(e.target.value)} onBlur={() => void title.flush()} autoFocus={!note.title} />
      <div className="mb-5 mt-3 flex flex-wrap items-center gap-1.5 border-b pb-4">
        <input aria-label="Category" list="note-categories" className="h-7 w-32 rounded-md border bg-transparent px-2 text-[13px] outline-none focus-visible:border-ring" placeholder="Category" value={category.value} onChange={(e) => category.onChange(e.target.value)} onBlur={() => void category.flush()} />
        <datalist id="note-categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
        {visibleTags(note).map((t) => (
          <span key={t} className="inline-flex h-7 items-center rounded-md bg-muted pl-2 text-[13px]">#{t}<button aria-label={`Remove tag ${t}`} className="flex h-full items-center px-1.5 text-muted-foreground hover:text-foreground" onClick={() => void patch("notes", note.id, { tags: note.tags.filter((x) => x !== t) })}><X className="size-3" /></button></span>
        ))}
        <input aria-label="Add a tag" className="h-7 w-24 bg-transparent px-2 text-[13px] outline-none placeholder:text-muted-foreground" placeholder="Add tag" value={tagDraft} onChange={(e) => setTagDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addTag(); } }} onBlur={addTag} />
      </div>
      {mode === "write" ? (
        <Textarea aria-label="Note" className="min-h-72 border-0 px-0 font-reading text-[17px] leading-relaxed focus-visible:ring-0 md:text-[17px]" placeholder="Write in Markdown. Link another note with [[its title]]." value={body.value} onChange={(e) => body.onChange(e.target.value)} onBlur={() => void body.flush()} />
      ) : body.value.trim() ? (
        <div
          className="[&_input]:pointer-events-auto [&_input]:size-4 [&_input]:accent-(--ring)"
          onClickCapture={(e) => {
            const box = e.target as HTMLElement;
            if (box.tagName !== "INPUT") return;
            e.preventDefault();
            toggleTask([...e.currentTarget.querySelectorAll("input[type=checkbox]")].indexOf(box));
          }}
        >
          <UserMarkdown notes={notes} interactiveTasks>{body.value}</UserMarkdown>
        </div>
      ) : (
        <button className="text-muted-foreground" onClick={() => setMode("write")}>This note is empty. Start writing.</button>
      )}
      <div className="mt-8 space-y-3 border-t pt-5">
        <LinkPicker label="Link a note" value={note.linkedNoteIds} options={others.map((n) => ({ id: n.id, label: n.title || "Untitled", href: noteHref(n.id) }))} onChange={(linkedNoteIds) => void patch("notes", note.id, { linkedNoteIds })} />
        <LessonPicker value={note.lessonIds} onChange={(lessonIds) => void patch("notes", note.id, { lessonIds })} />
        {backlinks.length > 0 && <p className="text-[13px] text-muted-foreground">Mentioned in {backlinks.map((n, i) => <span key={n.id}>{i > 0 && ", "}<button className="text-foreground underline decoration-input underline-offset-4" onClick={() => history.pushState(null, "", noteHref(n.id))}>{n.title || "Untitled"}</button></span>)}</p>}
      </div>
    </article>
  );
}
