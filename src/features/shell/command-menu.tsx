"use client";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Dialog as D } from "radix-ui";
import { BookOpen, FileText, Gamepad2, Highlighter, LibraryBig, MessagesSquare, NotebookPen, Shuffle, SpellCheck2 } from "lucide-react";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { overlayClass } from "@/components/ui/dialog";
import { DomainBrick } from "@/components/domain";
import { useRows } from "@/hooks/use-data";
import { getLesson, lessonHref } from "@/lib/content";
import { create } from "@/lib/db/repo";
import { loadSearchIndex, search, type SearchHit, type SearchIndex } from "@/lib/search";
import { NAV_FLAT } from "./nav";
import { tr } from "@/lib/i18n";

const EVENT = "rebuild:search";
export const openCommandMenu = () => window.dispatchEvent(new Event(EVENT));

const GROUPS: { type: SearchHit["type"]; label: string; icon: typeof BookOpen }[] = [
  { type: "lesson", get label() { return tr("Lessons"); }, icon: BookOpen },
  { type: "note", get label() { return tr("Notes"); }, icon: FileText },
  { type: "vocab", get label() { return tr("Vocabulary"); }, icon: SpellCheck2 },
  { type: "media", get label() { return tr("Books & media"); }, icon: LibraryBig },
  { type: "highlight", get label() { return tr("Highlights"); }, icon: Highlighter },
];

export function CommandMenu() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(EVENT, onOpen);
    };
  }, []);
  return (
    <D.Root open={open} onOpenChange={setOpen}>
      <D.Portal>
        <D.Overlay className={overlayClass} />
        <D.Content aria-describedby={undefined} className="fixed left-1/2 top-[12vh] z-50 w-[calc(100%-1.5rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-xl border bg-popover shadow-2xl shadow-black/40 duration-150 data-[state=open]:animate-in data-[state=open]:fade-in-0">
          <D.Title className="sr-only">{tr("Search everything")}</D.Title>
          <Palette close={() => setOpen(false)} />
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}

function Palette({ close }: { close: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState<SearchIndex>([]);
  const notes = useRows("notes");
  const vocab = useRows("vocab");
  const media = useRows("media");
  const highlights = useRows("highlights");
  const progress = useRows("lessonProgress");
  useEffect(() => void loadSearchIndex().then(setIndex), []);

  const hits = useMemo(
    () => search(query, { index, notes: notes ?? [], vocab: vocab ?? [], media: media ?? [], highlights: highlights ?? [], progress: progress ?? [] }),
    [query, index, notes, vocab, media, highlights, progress],
  );
  const go = (href: string) => {
    close();
    router.push(href);
  };
  const newNote = async () => {
    const note = await create("notes", { title: query.trim(), body: "", category: "Ideas", tags: [], linkedNoteIds: [], lessonIds: [], pinned: false });
    go(`/library?tab=notes&note=${note.id}`);
  };
  const recent = (progress ?? []).filter((p) => p.openedAt).sort((a, b) => b.openedAt!.localeCompare(a.openedAt!)).slice(0, 4);

  return (
    <Command shouldFilter={false} loop>
      <CommandInput autoFocus value={query} onValueChange={setQuery} placeholder={tr("Search lessons, notes, words, books…")} />
      <CommandList>
        {query.trim() ? (
          <>
            {GROUPS.map(({ type, label, icon: Icon }) => {
              const group = hits.filter((h) => h.type === type);
              return group.length ? (
                <CommandGroup key={type} heading={label}>
                  {group.map((h) => (
                    <CommandItem key={`${type}:${h.id}`} value={`${type}:${h.id}`} onSelect={() => go(h.href)}>
                      {h.domain ? <DomainBrick domain={h.domain} /> : <Icon />}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{h.title}</span>
                        {h.detail && <span className="block truncate text-xs text-muted-foreground">{h.detail}</span>}
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              ) : null;
            })}
            <CommandGroup heading={tr("Create")}>
              <CommandItem value="new-note" onSelect={() => void newNote()}><NotebookPen />{tr("New note “{0}”", query.trim())}</CommandItem>
            </CommandGroup>
          </>
        ) : (
          <>
            {recent.length > 0 && (
              <CommandGroup heading={tr("Recently opened")}>
                {recent.map((p) => {
                  const l = getLesson(p.id);
                  return l && <CommandItem key={p.id} value={`recent:${p.id}`} onSelect={() => go(lessonHref(p.id))}><DomainBrick domain={l.domain} />{l.title}</CommandItem>;
                })}
              </CommandGroup>
            )}
            <CommandGroup heading={tr("Do")}>
              <CommandItem value="new-note" onSelect={() => void newNote()}><NotebookPen />{tr("New note")}</CommandItem>
              <CommandItem value="random" onSelect={() => go("/discover?random=1")}><Shuffle />{tr("Random discovery")}</CommandItem>
              <CommandItem value="interview" onSelect={() => go("/flutter?tab=interview")}><MessagesSquare />{tr("Random interview question")}</CommandItem>
              <CommandItem value="games" onSelect={() => go("/english?tab=games")}><Gamepad2 />{tr("English games and tests")}</CommandItem>
            </CommandGroup>
            <CommandGroup heading={tr("Go to")}>
              {NAV_FLAT.map((n) => <CommandItem key={n.href} value={`go:${n.href}`} onSelect={() => go(n.href)}><n.icon />{n.label}</CommandItem>)}
            </CommandGroup>
          </>
        )}
        <CommandEmpty className="px-3 py-6 text-center text-sm text-muted-foreground">{tr("Nothing found.")}</CommandEmpty>
      </CommandList>
    </Command>
  );
}
