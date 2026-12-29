import generated from "@/generated/catalog.json";
import type { Domain } from "@/lib/domains";
import { lang } from "@/lib/i18n";
import type { LessonMeta } from "./types";

export * from "./types";

type Translated = Pick<LessonMeta, "title" | "category" | "summary" | "quiz">;

/** Generated from /content by scripts/build-content.mjs. The texts follow the interface language where a translation exists. */
export const LESSONS = (generated as unknown as (LessonMeta & { uk?: Translated })[]).map(({ uk, ...en }): LessonMeta => {
  if (!uk) return en;
  const text = () => (lang() === "uk" ? uk : en);
  return {
    ...en,
    get title() { return text().title; },
    get category() { return text().category; },
    get summary() { return text().summary; },
    get quiz() { return text().quiz; },
  };
});
const byId = new Map(LESSONS.map((l) => [l.id, l]));

export const getLesson = (id: string | null | undefined) => (id ? byId.get(id) : undefined);
export const lessonsIn = (domain: Domain) => LESSONS.filter((l) => l.domain === domain);
export const categoriesIn = (domain: Domain) => [...new Set(lessonsIn(domain).map((l) => l.category))];
export const lessonHref = (id: string) => `/lesson/${id}`;
