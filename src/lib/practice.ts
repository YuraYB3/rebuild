import { db, getMeta } from "@/lib/db";
import { create } from "@/lib/db/repo";
import type { Domain } from "@/lib/domains";
import { toDay } from "@/lib/dates";

/** How the last answers went, by question. Kept on this device, and used only to choose what to ask next. */
export type Marks = Record<string, { ok: boolean; at: number }>;
export type Bank = "grammar" | "flutter" | "interview" | "words" | "order" | "listen";
const key = (bank: Bank) => `practice:${bank}`;

export const getMarks = async (bank: Bank) => (await getMeta<Marks>(key(bank))) ?? {};
/** Saves an answer and returns all the marks. */
export function mark(bank: Bank, id: string, ok: boolean): Promise<Marks> {
  return db.transaction("rw", db.meta, async () => {
    const marks = (await db.meta.get(key(bank)))?.value as Marks | undefined;
    const next = { ...marks, [id]: { ok, at: Date.now() } };
    await db.meta.put({ key: key(bank), value: next });
    return next;
  });
}

export function shuffled<T>(list: readonly T[], rand: () => number = Math.random): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Random, but questions that went wrong and new ones come first, and known ones from long ago before recent ones. */
export function choose<T extends { id: string }>(items: readonly T[], marks: Marks, count: number, rand: () => number = Math.random): T[] {
  const newest = Math.max(1, ...Object.values(marks).map((m) => m.at));
  const oldest = Math.min(newest, ...Object.values(marks).map((m) => m.at));
  const weight = (i: T) => {
    const m = marks[i.id];
    if (!m) return 1;
    if (!m.ok) return 1.3;
    return 0.1 + 0.2 * ((newest - m.at) / Math.max(1, newest - oldest));
  };
  // Weighted sampling without replacement: the largest u^(1/w) win.
  return items
    .map((i) => ({ i, k: Math.pow(rand(), 1 / weight(i)) }))
    .sort((a, b) => b.k - a.k)
    .slice(0, count)
    .map((x) => x.i);
}

/** Adds the time of a finished round to the learning time, unless the timer is already counting it. */
export async function logRound(title: string, domain: Domain, startedAt: number) {
  if (localStorage.getItem("rebuild:session")) return 0;
  const minutes = Math.min(30, Math.max(1, Math.round((Date.now() - startedAt) / 60_000)));
  const at = new Date(startedAt);
  await create("sessions", { domain, title, lessonId: null, minutes, day: toDay(at), startedAt: at.toISOString() });
  return minutes;
}

export const secondsSince = (startedAt: number) => Math.round((Date.now() - startedAt) / 1000);

/** Same words, whatever the case, punctuation and kind of apostrophe. */
export const sameText = (a: string, b: string) => normal(a) === normal(b);
export const normal = (s: string) => s.toLowerCase().replace(/[’‘`]/g, "'").replace(/[^\p{L}\p{N}' ]/gu, " ").replace(/\s+/g, " ").trim();
