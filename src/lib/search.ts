import { getLesson, lessonHref, LESSONS } from "@/lib/content";
import type { Highlight, LessonProgress, MediaEntry, Note, VocabCard } from "@/lib/db/types";
import type { Domain } from "@/lib/domains";
import { lang, tr } from "@/lib/i18n";

export type SearchIndex = { id: string; text: string; uk?: string }[];
export interface SearchHit { type: "lesson" | "note" | "vocab" | "media" | "highlight"; id: string; title: string; detail: string; href: string; domain?: Domain }

let loading: Promise<SearchIndex> | null = null;
export function loadSearchIndex(): Promise<SearchIndex> {
  loading ??= fetch("/search-index.json")
    .then((r) => (r.ok ? (r.json() as Promise<SearchIndex>) : []))
    .catch(() => {
      loading = null;
      return [];
    });
  return loading;
}

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "");

/** Every word has to appear somewhere. Titles count most, and the start of a word counts more than its middle. */
export function score(terms: string[], fields: [text: string, weight: number][]): number {
  let total = 0;
  for (const t of terms) {
    let best = 0;
    for (const [text, weight] of fields) {
      const n = norm(text);
      const at = n.indexOf(t);
      if (at < 0) continue;
      const startsWord = at === 0 || !/[\p{L}\p{N}]/u.test(n[at - 1]) || new RegExp(`(^|[^\\p{L}\\p{N}])${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "u").test(n);
      best = Math.max(best, weight * (startsWord ? 2 : 1));
    }
    if (!best) return 0;
    total += best;
  }
  return total;
}

export function snippet(text: string, term: string, radius = 45): string {
  const at = norm(text).indexOf(term);
  if (at < 0) return text.slice(0, radius * 2);
  const from = Math.max(0, at - radius);
  return `${from ? "…" : ""}${text.slice(from, at + term.length + radius).replace(/\s+/g, " ").trim()}…`;
}

export function search(
  query: string,
  data: { index: SearchIndex; notes: Note[]; vocab: VocabCard[]; media: MediaEntry[]; highlights: Highlight[]; progress: LessonProgress[] },
): SearchHit[] {
  const terms = norm(query).split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  const out: (SearchHit & { score: number })[] = [];
  const add = (hit: SearchHit, s: number) => s > 0 && out.push({ ...hit, score: s });
  const body = new Map(data.index.map((i) => [i.id, lang() === "uk" && i.uk ? `${i.uk} ${i.text}` : i.text]));
  const own = new Map(data.progress.map((p) => [p.id, p.note]));

  for (const l of LESSONS) {
    const text = body.get(l.id) ?? "";
    const note = own.get(l.id) ?? "";
    const s = score(terms, [[l.title, 10], [l.category, 5], [l.summary, 4], [note, 4], [text, 1]]);
    const inMeta = score(terms, [[l.title, 1], [l.summary, 1], [l.category, 1]]) > 0;
    add({ type: "lesson", id: l.id, title: l.title, domain: l.domain, href: lessonHref(l.id), detail: inMeta ? l.summary : snippet(score(terms, [[note, 1]]) ? tr("Your note: {0}", note) : text, terms[0]) }, s);
  }
  for (const n of data.notes)
    add({ type: "note", id: n.id, title: n.title || tr("Untitled"), href: `/library?tab=notes&note=${encodeURIComponent(n.id)}`, detail: snippet(n.body, terms[0]) }, score(terms, [[n.title, 10], [n.tags.join(" "), 6], [n.category, 4], [n.body, 3]]));
  for (const v of data.vocab)
    add({ type: "vocab", id: v.id, title: v.term, href: `/english?tab=vocabulary&word=${encodeURIComponent(v.id)}`, detail: `${v.definition}${v.translation ? ` · ${v.translation}` : ""}` }, score(terms, [[v.term, 10], [v.translation, 8], [v.definition, 3], [v.note, 3], [v.example, 1]]));
  for (const m of data.media)
    add({ type: "media", id: m.id, title: m.title, href: `/library?tab=media&entry=${encodeURIComponent(m.id)}`, detail: m.creator }, score(terms, [[m.title, 10], [m.creator, 7], [m.category, 3], [[m.notes, m.review, m.takeaways].join(" "), 2]]));
  for (const h of data.highlights) {
    const l = getLesson(h.lessonId);
    if (l) add({ type: "highlight", id: h.id, title: h.quote, domain: l.domain, href: lessonHref(l.id), detail: l.title }, score(terms, [[h.quote, 4], [h.comment, 4]]));
  }
  const limit = { lesson: 6, note: 5, vocab: 4, media: 3, highlight: 3 };
  const used: Record<string, number> = {};
  return out.sort((a, b) => b.score - a.score).filter((h) => (used[h.type] = (used[h.type] ?? 0) + 1) <= limit[h.type]);
}
