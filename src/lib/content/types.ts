import type { Domain } from "@/lib/domains";
import { tr } from "@/lib/i18n";

export type Difficulty = "intro" | "intermediate" | "advanced";
export const DIFFICULTY_LABEL: Record<Difficulty, string> = { get intro() { return tr("Introductory"); }, get intermediate() { return tr("Intermediate"); }, get advanced() { return tr("Advanced"); } };

export interface QuizQuestion {
  q: string;
  options: string[];
  /** Index in `options`. */
  answer: number;
  why: string;
}

/** What the client needs to list, plan and review a lesson. The body is rendered on the server. */
export interface LessonMeta {
  id: string;
  title: string;
  domain: Domain;
  category: string;
  difficulty: Difficulty;
  minutes: number;
  summary: string;
  order: number;
  related: string[];
  quiz: QuizQuestion[];
}
