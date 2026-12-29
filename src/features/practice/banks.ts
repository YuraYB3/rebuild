import { FLUTTER_TESTS } from "@/data/flutter-tests";
import { GRAMMAR_TESTS, type TestItem } from "@/data/grammar-tests";
import { lessonsIn } from "@/lib/content";
import type { Domain } from "@/lib/domains";
import type { Question } from "./test";

const own = (prefix: string, items: TestItem[]): Question[] => items.map(({ topic, q, code, options, why }) => ({ id: `${prefix}:${q.slice(0, 60)}${options[0].slice(0, 20)}`, topic, q, code, options, answer: 0, why }));
const fromLessons = (domain: Domain): Question[] => lessonsIn(domain).flatMap((l) => l.quiz.map((q, i) => ({ id: `${l.id}:${i}`, topic: l.category, ...q })));

export const FLUTTER_BANK = [...own("f", FLUTTER_TESTS), ...fromLessons("flutter")];
export const ENGLISH_BANK = [...own("g", GRAMMAR_TESTS), ...fromLessons("english")];
