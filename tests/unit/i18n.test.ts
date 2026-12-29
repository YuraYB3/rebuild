import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { afterEach, describe, expect, it } from "vitest";
import { SPARKS } from "@/data/sparks";
import { THOUGHTS } from "@/data/thoughts";
import { LESSONS } from "@/lib/content";
import { activate, plural, tr, ukForm } from "@/lib/i18n";
import { UK, UK_NOUNS } from "@/lib/i18n/uk";
import { relativeDay, toDay } from "@/lib/dates";
import { storedTitle } from "@/lib/stored-title";

function used() {
  const texts = new Set<string>();
  const nouns = new Set<string>();
  for (const f of fs.readdirSync("src", { recursive: true, encoding: "utf8" })) {
    if (!/\.tsx?$/.test(f) || f.includes("i18n")) continue;
    const sf = ts.createSourceFile(f, fs.readFileSync(path.join("src", f), "utf8"), ts.ScriptTarget.Latest, true);
    const walk = (n: ts.Node) => {
      if (ts.isCallExpression(n) && ts.isIdentifier(n.expression)) {
        const [a, b] = n.arguments;
        if (n.expression.text === "tr" && a && ts.isStringLiteral(a)) texts.add(a.text);
        if (n.expression.text === "plural" && b && ts.isStringLiteral(b)) nouns.add(b.text);
      }
      ts.forEachChild(n, walk);
    };
    walk(sf);
  }
  return { texts, nouns };
}

describe("translations", () => {
  afterEach(() => activate("en"));

  it("covers every text of the interface", () => {
    const { texts, nouns } = used();
    expect(texts.size).toBeGreaterThan(500);
    const all = [...texts, ...THOUGHTS, ...SPARKS.flatMap((s) => [s.text, s.subject, s.kind])];
    expect(all.filter((t) => !(t in UK))).toEqual([]);
    expect([...nouns].filter((n) => !(n in UK_NOUNS))).toEqual([]);
  });

  it("has every Discover and Psychology lesson, with the same right answers", () => {
    const en = LESSONS.map((l) => ({ title: l.title, answers: l.quiz.map((q) => q.answer) }));
    activate("uk");
    LESSONS.forEach((l, i) => {
      if (l.domain === "discover" || l.domain === "psychology") expect(`${l.title} ${l.category}`, l.id).toMatch(/[а-яіїєґ]/i);
      else expect(l.title).toBe(en[i].title);
      expect(l.quiz.map((q) => q.answer)).toEqual(en[i].answers);
    });
  });

  it("keeps the same placeholders", () => {
    const slots = (s: string) => [...new Set([...s.matchAll(/\{(\d)/g)].map((m) => m[1]))].sort().join();
    expect(Object.entries(UK).filter(([en, uk]) => slots(en) !== slots(uk))).toEqual([]);
  });

  it("chooses Ukrainian word forms", () => {
    const f = ["день", "дні", "днів"];
    expect([1, 2, 5, 11, 12, 21, 22, 25, 111, 112].map((n) => ukForm(n, f))).toEqual(["день", "дні", "днів", "днів", "днів", "день", "дні", "днів", "днів", "днів"]);
    activate("uk");
    expect(plural(3, "word")).toBe("3 слова");
    expect(tr("{0} minutes", 21)).toBe("21 хвилина");
    const day = new Date();
    day.setDate(day.getDate() + 2);
    expect(relativeDay(day.toISOString(), toDay())).toBe("через 2 дні");
  });

  it("shows stored titles in the current language, and leaves own titles alone", () => {
    const title = (t: string) => storedTitle({ title: t, lessonId: null });
    expect(title("Review 12 English words")).toBe("Review 12 English words");
    activate("uk");
    expect(title("Review 12 English words")).toBe("Повторити англійські слова: 12");
    expect(title("Прочитати 20 сторінок")).toBe("Прочитати 20 сторінок");
  });
});
