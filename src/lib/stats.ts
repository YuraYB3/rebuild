import type { LessonMeta } from "@/lib/content/types";
import { DOMAINS, type Domain } from "@/lib/domains";
import type { LessonProgress, MediaEntry, Note, Reflection, Review, Session, VocabCard } from "@/lib/db/types";
import { addDays, diffDays, startOfWeek, toDay, type Day } from "@/lib/dates";
import { tr } from "@/lib/i18n";

export interface Activity {
  lessons: LessonMeta[];
  progress: LessonProgress[];
  sessions: Session[];
  vocab: VocabCard[];
  reviews: Review[];
  reflections: Reflection[];
  notes: Note[];
  media: MediaEntry[];
}

export const emptyByDomain = (): Record<Domain, number> => ({ flutter: 0, english: 0, psychology: 0, discover: 0 });

export function minutesByDomain(sessions: Session[], from?: Day, to?: Day) {
  const out = emptyByDomain();
  for (const s of sessions) if ((!from || s.day >= from) && (!to || s.day <= to)) out[s.domain] += s.minutes;
  return out;
}

/** Days with any learning on them, oldest first. */
export function activeDays(a: Pick<Activity, "sessions" | "reviews" | "progress">): Day[] {
  const days = new Set<Day>();
  a.sessions.forEach((s) => days.add(s.day));
  a.reviews.forEach((r) => days.add(r.day));
  a.progress.forEach((p) => p.completedAt && days.add(toDay(new Date(p.completedAt))));
  return [...days].sort();
}

/** Rest is part of recovery: this many quiet days in a row leave the rhythm intact. */
export const REST_DAYS = 3;

/** Number of learning days in the current run. Rest days are not counted, and do not end it. */
export function rhythm(days: Day[], today: Day): number {
  if (!days.length || diffDays(today, days[days.length - 1]) > REST_DAYS + 1) return 0;
  let run = 1;
  for (let i = days.length - 1; i > 0 && diffDays(days[i], days[i - 1]) <= REST_DAYS + 1; i--) run++;
  return run;
}

const completed = (p: LessonProgress) => p.status === "completed";

export function xp(a: Activity): number {
  return Math.round(
    a.sessions.reduce((n, s) => n + s.minutes, 0) +
      a.progress.filter((p) => completed(p) && p.track === "learn").length * 20 +
      a.reviews.length * 2 +
      a.reflections.length * 5,
  );
}

/** Level n starts at 60·n·(n−1) XP: quick at first, about two weeks a level later on. */
export function level(points: number) {
  const n = Math.floor((1 + Math.sqrt(1 + points / 15)) / 2);
  const start = 60 * n * (n - 1);
  const next = 60 * (n + 1) * n;
  return { level: n, start, next, progress: (points - start) / (next - start) };
}

export interface Achievement {
  id: string;
  group: "Milestones" | "Explorer" | "Consistency";
  title: string;
  description: string;
  value: number;
  target: number;
  unit?: "min";
}

export function achievements(a: Activity): Achievement[] {
  const done = a.progress.filter(completed);
  const doneIds = new Set(done.map((p) => p.id));
  const doneLessons = a.lessons.filter((l) => doneIds.has(l.id));
  const inDomain = (d: Domain) => doneLessons.filter((l) => l.domain === d);
  const total = a.sessions.reduce((n, s) => n + s.minutes, 0);
  const by = minutesByDomain(a.sessions);
  const words = a.vocab.filter((v) => v.firstReviewedAt).length;
  const strong = a.vocab.filter((v) => (v.srs?.stability ?? 0) >= 21).length;
  const days = activeDays(a).length;
  const cats = (d: Domain) => new Set(inDomain(d).map((l) => l.category)).size;
  const allCats = (d: Domain) => new Set(a.lessons.filter((l) => l.domain === d).map((l) => l.category)).size;
  const refreshed = a.reviews.filter((r) => r.kind === "lesson").length;
  return [
    { id: "lesson-1", group: "Milestones", title: tr("First brick"), description: tr("Complete your first lesson"), value: done.length, target: 1 },
    { id: "lesson-10", group: "Milestones", title: tr("Ten lessons in"), description: tr("Complete 10 lessons"), value: done.length, target: 10 },
    { id: "lesson-40", group: "Milestones", title: tr("Load-bearing"), description: tr("Complete 40 lessons"), value: done.length, target: 40 },
    { id: "hours-10", group: "Milestones", title: tr("Ten hours"), description: tr("Spend 10 hours learning"), value: total, target: 600, unit: "min" },
    { id: "hours-50", group: "Milestones", title: tr("Fifty hours"), description: tr("Spend 50 hours learning"), value: total, target: 3000, unit: "min" },
    { id: "flutter-10h", group: "Milestones", title: tr("Back under the hood"), description: tr("10 hours of Flutter"), value: by.flutter, target: 600, unit: "min" },
    { id: "words-25", group: "Milestones", title: tr("Warm-up vocabulary"), description: tr("Learn 25 English words"), value: words, target: 25 },
    { id: "words-100", group: "Milestones", title: tr("A hundred words"), description: tr("Learn 100 English words"), value: words, target: 100 },
    { id: "words-strong-50", group: "Milestones", title: tr("They stuck"), description: tr("Keep 50 words in memory for 3 weeks or more"), value: strong, target: 50 },
    { id: "refresh-25", group: "Milestones", title: tr("Still sharp"), description: tr("Refresh 25 concepts you already knew"), value: refreshed, target: 25 },
    { id: "explore-all", group: "Explorer", title: tr("Four corners"), description: tr("Complete a lesson in every area"), value: DOMAINS.filter((d) => inDomain(d).length > 0).length, target: 4 },
    { id: "explore-discover-5", group: "Explorer", title: tr("Wanderer"), description: tr("Explore 5 subjects in Discover"), value: cats("discover"), target: 5 },
    { id: "explore-discover-all", group: "Explorer", title: tr("Polymath's map"), description: tr("Explore every subject in Discover"), value: cats("discover"), target: allCats("discover") },
    { id: "psychology-5", group: "Explorer", title: tr("Observer"), description: tr("Complete 5 psychology topics"), value: inDomain("psychology").length, target: 5 },
    { id: "psychology-15", group: "Explorer", title: tr("Student of behaviour"), description: tr("Complete 15 psychology topics"), value: inDomain("psychology").length, target: 15 },
    { id: "notes-10", group: "Explorer", title: tr("Own words"), description: tr("Write 10 notes"), value: a.notes.length, target: 10 },
    { id: "media-5", group: "Explorer", title: tr("Off the shelf"), description: tr("Finish 5 books, films or podcasts"), value: a.media.filter((m) => m.status === "completed").length, target: 5 },
    { id: "days-7", group: "Consistency", title: tr("Seven days of learning"), description: tr("On any 7 days, not in a row"), value: days, target: 7 },
    { id: "days-30", group: "Consistency", title: tr("Thirty days of learning"), description: tr("On any 30 days, not in a row"), value: days, target: 30 },
    { id: "days-100", group: "Consistency", title: tr("A hundred days"), description: tr("On any 100 days, not in a row"), value: days, target: 100 },
    { id: "reflect-10", group: "Consistency", title: tr("Looking back"), description: tr("Write 10 daily reflections"), value: a.reflections.length, target: 10 },
  ];
}

export type Grain = "day" | "week" | "month";

/** Minutes per period and domain, with empty periods kept so the time axis is honest. */
export function timeSeries(sessions: Session[], grain: Grain, today: Day) {
  const key = (d: Day) => (grain === "day" ? d : grain === "week" ? startOfWeek(d) : `${d.slice(0, 7)}-01`);
  const keys: Day[] = [];
  if (grain === "day") for (let i = 13; i >= 0; i--) keys.push(addDays(today, -i));
  if (grain === "week") for (let i = 11; i >= 0; i--) keys.push(addDays(startOfWeek(today), -7 * i));
  if (grain === "month") {
    const [y, m] = today.split("-").map(Number);
    for (let i = 11; i >= 0; i--) keys.push(toDay(new Date(y, m - 1 - i, 1, 12)));
  }
  const rows = new Map(keys.map((k) => [k, { period: k, ...emptyByDomain() }]));
  for (const s of sessions) {
    const row = rows.get(key(s.day));
    if (row) row[s.domain] += s.minutes;
  }
  return [...rows.values()];
}

/** Running totals at the end of each of the last 12 weeks. */
export function cumulative(a: Pick<Activity, "progress" | "vocab">, today: Day) {
  const lessonDays = a.progress.filter((p) => completed(p) && p.completedAt).map((p) => toDay(new Date(p.completedAt!)));
  const wordDays = a.vocab.filter((v) => v.firstReviewedAt).map((v) => toDay(new Date(v.firstReviewedAt!)));
  return Array.from({ length: 12 }, (_, i) => {
    const end = addDays(startOfWeek(today), -7 * (11 - i) + 6);
    return { period: end > today ? today : end, lessons: lessonDays.filter((d) => d <= end).length, words: wordDays.filter((d) => d <= end).length };
  });
}
