import { describe, expect, it } from "vitest";
import { FLUTTER_TESTS } from "@/data/flutter-tests";
import { GRAMMAR_TESTS, SENTENCES } from "@/data/grammar-tests";
import { INTERVIEW } from "@/data/interview";
import { ENGLISH_BANK, FLUTTER_BANK } from "@/features/practice/banks";
import { getLesson } from "@/lib/content";
import { vocabSeed } from "@/lib/db/seed";
import { findWord } from "@/lib/gap";
import { choose, sameText, shuffled } from "@/lib/practice";

describe("question banks", () => {
  it("have four different options, an explanation and unique ids", () => {
    for (const t of [...FLUTTER_TESTS, ...GRAMMAR_TESTS]) {
      expect(new Set(t.options).size, t.q).toBe(4);
      expect(t.why.length, t.q).toBeGreaterThan(20);
    }
    for (const bank of [ENGLISH_BANK, FLUTTER_BANK]) expect(new Set(bank.map((q) => q.id)).size).toBe(bank.length);
  });
  it("have complete interview questions with working links", () => {
    expect(new Set(INTERVIEW.map((q) => q.id)).size).toBe(INTERVIEW.length);
    for (const q of INTERVIEW) {
      expect(q.a.length, q.id).toBeGreaterThan(200);
      if (q.lessonId) expect(getLesson(q.lessonId), q.id).toBeDefined();
    }
  });
  it("have sentences without words that are lost with the punctuation", () => {
    for (const s of SENTENCES) expect(sameText(s.replace(/[?.!,]/g, ""), s)).toBe(true);
  });
});

describe("gaps", () => {
  it("finds a word in another form", () => {
    expect(findWord("An interface decouples the bloc.", "to decouple")).toEqual({ before: "An interface ", after: " the bloc." });
    expect(findWord("Nothing here.", "latency")).toBeNull();
  });
  it("finds almost every seeded word in its example", () => {
    const lost = vocabSeed().filter((v) => !findWord(v.example, v.term)).map((v) => v.term);
    expect(lost.length).toBeLessThan(20);
  });
});

describe("choosing questions", () => {
  const items = Array.from({ length: 20 }, (_, i) => ({ id: String(i) }));
  it("gives each question once", () => {
    expect(new Set(choose(items, {}, 20).map((i) => i.id)).size).toBe(20);
    expect(shuffled(items)).toHaveLength(20);
  });
  it("prefers missed questions to known ones", () => {
    const marks = Object.fromEntries(items.map((i, n) => [i.id, { ok: n >= 5, at: n }]));
    let missed = 0;
    for (let i = 0; i < 300; i++) if (Number(choose(items, marks, 1)[0].id) < 5) missed++;
    expect(missed).toBeGreaterThan(150);
  });
});
