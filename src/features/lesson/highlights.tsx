"use client";
import { useEffect, useState, type RefObject } from "react";
import { useRouter } from "next/navigation";
import { Highlighter, NotebookPen, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { SectionTitle } from "@/components/page";
import { Button } from "@/components/ui/button";
import { useRows } from "@/hooks/use-data";
import type { LessonMeta } from "@/lib/content";
import { create, remove, restore } from "@/lib/db/repo";
import { tr } from "@/lib/i18n";

/** Finds the quote in the rendered text. Only the ranges are painted, so the lesson's markup stays untouched. */
function findRange(root: HTMLElement, quote: string): Range | null {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: { node: Text; start: number }[] = [];
  let text = "";
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    nodes.push({ node, start: text.length });
    text += node.data;
  }
  // A selection across blocks holds line breaks that the text nodes don't have, so spaces are ignored.
  const map: number[] = [];
  let compact = "";
  for (let i = 0; i < text.length; i++) {
    if (/\s/.test(text[i])) continue;
    map.push(i);
    compact += text[i];
  }
  const needle = quote.replace(/\s/g, "");
  const at = needle ? compact.indexOf(needle) : -1;
  if (at < 0) return null;
  const locate = (offset: number) => {
    const n = nodes.findLast((x) => x.start <= offset)!;
    return [n.node, offset - n.start] as const;
  };
  const range = document.createRange();
  range.setStart(...locate(map[at]));
  const [endNode, endOffset] = locate(map[at + needle.length - 1]);
  range.setEnd(endNode, endOffset + 1);
  return range;
}

export function Highlights({ lesson, article }: { lesson: LessonMeta; article: RefObject<HTMLDivElement | null> }) {
  const router = useRouter();
  const rows = useRows("highlights")?.filter((h) => h.lessonId === lesson.id);
  const [selection, setSelection] = useState<{ quote: string; x: number; y: number } | null>(null);
  const key = rows?.map((r) => r.id).join();

  useEffect(() => {
    if (!article.current || !rows || !("highlights" in CSS)) return;
    const ranges = rows.map((r) => findRange(article.current!, r.quote)).filter((r) => r !== null);
    CSS.highlights.set("rebuild-highlight", new Highlight(...ranges));
    return () => void CSS.highlights.delete("rebuild-highlight");
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` stands for the rows
  }, [key, article]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const onChange = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const s = document.getSelection();
        const quote = s?.toString().trim() ?? "";
        if (!s || s.isCollapsed || quote.length < 3 || quote.length > 1200 || !article.current?.contains(s.getRangeAt(0).commonAncestorContainer)) return setSelection(null);
        const box = s.getRangeAt(0).getBoundingClientRect();
        setSelection({ quote, x: Math.min(Math.max(box.left + box.width / 2, 110), window.innerWidth - 110), y: box.bottom + 10 });
      }, 200);
    };
    const hide = () => setSelection(null);
    document.addEventListener("selectionchange", onChange);
    window.addEventListener("scroll", hide, { passive: true });
    return () => {
      clearTimeout(timer);
      document.removeEventListener("selectionchange", onChange);
      window.removeEventListener("scroll", hide);
    };
  }, [article]);

  const save = async () => {
    if (!selection) return;
    await create("highlights", { lessonId: lesson.id, quote: selection.quote, comment: "" });
    document.getSelection()?.removeAllRanges();
    setSelection(null);
  };
  const toNote = async () => {
    if (!selection) return;
    const quote = selection.quote.split(/\n+/).map((l) => `> ${l}`).join("\n>\n");
    const note = await create("notes", { title: lesson.title, body: `${quote}\n\n`, category: "From lessons", tags: [lesson.domain], linkedNoteIds: [], lessonIds: [lesson.id], pinned: false });
    router.push(`/library?tab=notes&note=${note.id}`);
  };
  const del = async (id: string) => {
    await remove("highlights", id);
    toast(tr("Highlight removed"), { action: { label: tr("Undo"), onClick: () => void restore("highlights", id) } });
  };

  return (
    <>
      {selection && (
        <div className="fixed z-40 flex -translate-x-1/2 gap-0.5 rounded-lg border bg-popover p-1 shadow-xl shadow-black/30" style={{ left: selection.x, top: selection.y }} onPointerDown={(e) => e.preventDefault()}>
          <Button variant="ghost" size="sm" onClick={() => void save()}><Highlighter />{tr("Highlight")}</Button>
          <Button variant="ghost" size="sm" onClick={() => void toNote()}><NotebookPen />{tr("New note")}</Button>
        </div>
      )}
      <section>
        <SectionTitle className="mb-1">{tr("Highlights")}</SectionTitle>
        {rows?.length ? (
          <ul className="space-y-2.5">
            {rows.map((h) => (
              <li key={h.id} className="group flex gap-2 border-l-2 border-discover/60 pl-3 text-[13px] leading-relaxed text-muted-foreground">
                <button className="line-clamp-4 flex-1 text-left hover:text-foreground" onClick={() => article.current && findRange(article.current, h.quote)?.startContainer.parentElement?.scrollIntoView({ behavior: "smooth", block: "center" })}>{h.quote}</button>
                <button aria-label={tr("Remove highlight")} className="self-start p-1 opacity-60 hover:text-foreground hover:opacity-100" onClick={() => void del(h.id)}><Trash2 className="size-3.5" /></button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[13px] text-muted-foreground">{tr("Select text in the lesson to keep it here.")}</p>
        )}
      </section>
    </>
  );
}
