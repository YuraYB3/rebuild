import generated from "@/generated/catalog.json";
import type { Domain } from "@/lib/domains";
import type { LessonMeta } from "./types";

export * from "./types";

/** Generated from /content by scripts/build-content.mjs. */
export const LESSONS = generated as unknown as LessonMeta[];
const byId = new Map(LESSONS.map((l) => [l.id, l]));

export const getLesson = (id: string | null | undefined) => (id ? byId.get(id) : undefined);
export const lessonsIn = (domain: Domain) => LESSONS.filter((l) => l.domain === domain);
export const categoriesIn = (domain: Domain) => [...new Set(lessonsIn(domain).map((l) => l.category))];
export const lessonHref = (id: string) => `/lesson/${id}`;
