import type { Domain } from "@/lib/domains";

export type Difficulty = "intro" | "intermediate" | "advanced";
export const DIFFICULTY_LABEL: Record<Difficulty, string> = { intro: "Introductory", intermediate: "Intermediate", advanced: "Advanced" };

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
