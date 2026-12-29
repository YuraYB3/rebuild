import type { LessonMeta } from "@/lib/content/types";
import { DOMAINS, type Domain } from "@/lib/domains";
import type { ActivityKind, EnergyMode, LessonProgress, PlanItem } from "@/lib/db/types";
import { isDue } from "@/lib/srs";
import { tr } from "@/lib/i18n";

export const MODES: Record<EnergyMode, { label: string; range: [number, number]; step: number; description: string }> = {
  low: { get label() { return tr("Low energy"); }, range: [5, 15], step: 5, get description() { return tr("Short reading, a few words, one good fact. 5 to 15 minutes each."); } },
  normal: { get label() { return tr("Normal"); }, range: [15, 40], step: 5, get description() { return tr("Regular lessons, exercises and reviews. 15 to 40 minutes each."); } },
  high: { get label() { return tr("High focus"); }, range: [30, 90], step: 15, get description() { return tr("Deep work on one or two hard things. 30 to 90 minutes each."); } },
};

export interface PlannerInput {
  mode: EnergyMode;
  lessons: LessonMeta[];
  progress: Map<string, LessonProgress>;
  dueVocab: number;
  /** Minutes per domain over the last week. Quieter domains come up more. */
  recent: Record<Domain, number>;
  preferredMinutes: number;
  /** Changes the choice of lessons. The same seed gives the same plan. */
  seed: string;
  carried?: PlanItem[];
}

/** Small seeded generator, so a plan does not change between renders or devices. */
export function seeded(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

const clamp = (n: number, [min, max]: [number, number]) => Math.max(min, Math.min(max, n));
const toStep = (n: number, step: number) => Math.max(step, Math.round(n / step) * step);

function item(kind: ActivityKind, domain: Domain, title: string, href: string, minutes: number, lessonId: string | null = null): PlanItem {
  return { id: `${kind}:${lessonId ?? domain}`, kind, domain, title, href, minutes, lessonId, status: "planned" };
}

const LEVEL = { intro: 0, intermediate: 1, advanced: 2 } as const;

/** Unfinished first, then new, in an order that suits the energy level. */
export function rankLessons(input: Pick<PlannerInput, "mode" | "lessons" | "progress" | "seed">, domain: Domain): LessonMeta[] {
  const rand = seeded(`${input.seed}:${domain}`);
  return input.lessons
    .filter((l) => l.domain === domain)
    .map((l) => {
      const p = input.progress.get(l.id);
      if (p?.status === "completed" || p?.track === "refresh") return null;
      let score = rand() * (domain === "discover" ? 3 : 1);
      if (p?.status === "in_progress") score += 3;
      if (p?.bookmarked) score += 0.8;
      const level = LEVEL[l.difficulty];
      if (input.mode === "low") score += (2 - level) * 1.2 - l.minutes / 20;
      if (input.mode === "high") score += level * 1.2;
      score -= l.order / 40;
      return { l, score };
    })
    .filter((x) => x !== null)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.l);
}

export function generatePlan(input: PlannerInput): PlanItem[] {
  const { mode, preferredMinutes, dueVocab, lessons, progress, recent, seed } = input;
  const { range } = MODES[mode];
  const rand = seeded(seed);
  const pick = (d: Domain) => rankLessons(input, d)[0];
  const lesson = (d: Domain, minutes: number): PlanItem | null => {
    const l = pick(d);
    return l ? item(d === "discover" ? "discovery" : "lesson", d, l.title, `/lesson/${l.id}`, clamp(toStep(minutes, 5), range), l.id) : null;
  };
  const dueLessons = lessons.filter((l) => isDue(progress.get(l.id)?.dueAt ?? null));
  const reviewItem = (minutes: number) => {
    if (!dueLessons.length) return null;
    const counts = DOMAINS.map((d) => [d, dueLessons.filter((l) => l.domain === d).length] as const).sort((a, b) => b[1] - a[1]);
    return item("review", counts[0][0], `Refresh ${dueLessons.length} ${dueLessons.length === 1 ? "concept" : "concepts"} you know`, "/review?deck=lessons", minutes);
  };
  const vocab = (minutes: number) =>
    item("vocab", "english", dueVocab > 0 ? `Review ${Math.min(dueVocab, 40)} English words` : "Learn a few new English words", "/review?deck=vocab", minutes);
  const speaking = (minutes: number) => item("speaking", "english", "Answer one question aloud", "/english?tab=speaking", minutes);
  const writing = (minutes: number) => item("writing", "english", "Write and polish a short text", "/english?tab=writing", minutes);

  let out: (PlanItem | null)[];
  if (mode === "low") {
    const quiet: Domain = recent.flutter <= recent.psychology ? "flutter" : "psychology";
    out = [vocab(5), lesson("discover", 10), rand() < 0.7 ? lesson("psychology", 10) : lesson(quiet, 15), reviewItem(5)];
  } else if (mode === "normal") {
    const main = clamp(toStep(preferredMinutes, 5), [20, 40]);
    const english = rand() < 0.55 ? lesson("english", main - 5) : rand() < 0.5 ? speaking(15) : writing(20);
    out = [lesson("flutter", main), dueVocab > 0 ? vocab(15) : english, lesson("psychology", 20), lesson("discover", 15), reviewItem(15)];
  } else {
    out = [lesson("flutter", 60), reviewItem(30), rand() < 0.5 ? lesson("english", 45) : writing(45), recent.discover <= recent.psychology ? lesson("discover", 45) : lesson("psychology", 45)];
  }

  const limit = mode === "high" ? 3 : 4;
  const items = out.filter((x) => x !== null);
  const carried = (input.carried ?? []).map((c) => ({ ...c, status: "planned" as const, carried: true, minutes: clamp(c.minutes, range) }));
  const seen = new Set<string>();
  return [...carried.slice(0, 2), ...items]
    .filter((i) => !seen.has(i.id) && seen.add(i.id))
    .slice(0, limit + Math.min(carried.length, 1));
}

/** Other things that could take an item's place. */
export function alternatives(input: PlannerInput, current: PlanItem, used: PlanItem[]): PlanItem[] {
  const taken = new Set(used.map((i) => i.id));
  const { range } = MODES[input.mode];
  const m = clamp(current.minutes, range);
  const lessons = [current.domain, ...DOMAINS.filter((d) => d !== current.domain)].flatMap((d, i) =>
    rankLessons(input, d)
      .slice(0, i === 0 ? 5 : 2)
      .map((l) => item(d === "discover" ? "discovery" : "lesson", d, l.title, `/lesson/${l.id}`, m, l.id)),
  );
  return [
    ...lessons,
    item("vocab", "english", "Review English words", "/review?deck=vocab", m),
    item("speaking", "english", "Answer one question aloud", "/english?tab=speaking", m),
    item("writing", "english", "Write and polish a short text", "/english?tab=writing", m),
    item("reading", "discover", "Read or watch something from your library", "/library", m),
  ].filter((i) => !taken.has(i.id));
}
