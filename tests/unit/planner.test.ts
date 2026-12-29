import { describe, expect, it } from "vitest";
import { LESSONS } from "@/lib/content";
import type { EnergyMode, LessonProgress } from "@/lib/db/types";
import { alternatives, generatePlan, MODES, type PlannerInput } from "@/lib/planner";
import { emptyByDomain } from "@/lib/stats";

const input = (over: Partial<PlannerInput> = {}): PlannerInput => ({ mode: "normal", lessons: LESSONS, progress: new Map(), dueVocab: 5, recent: emptyByDomain(), preferredMinutes: 25, seed: "2026-12-29", ...over });
const progress = (id: string, over: Partial<LessonProgress>) => [id, { id, track: "learn", status: "untouched", dueAt: null, ...over } as LessonProgress] as const;

describe("generatePlan", () => {
  it.each(Object.keys(MODES) as EnergyMode[])("keeps %s mode within its time range", (mode) => {
    for (let i = 0; i < 40; i++) {
      const plan = generatePlan(input({ mode, seed: `s${i}` }));
      expect(plan.length).toBeGreaterThanOrEqual(2);
      for (const item of plan) {
        expect(item.minutes).toBeGreaterThanOrEqual(MODES[mode].range[0]);
        expect(item.minutes).toBeLessThanOrEqual(MODES[mode].range[1]);
      }
      expect(new Set(plan.map((p) => p.id)).size).toBe(plan.length);
    }
  });
  it("gives the same plan for the same day", () => expect(generatePlan(input())).toEqual(generatePlan(input())));
  it("offers no finished lesson as new", () => {
    const done = new Map(LESSONS.map((l) => progress(l.id, { status: "completed" })));
    expect(generatePlan(input({ progress: done })).filter((i) => i.lessonId)).toEqual([]);
  });
  it("puts postponed activities first, marked as carried", () => {
    const [first] = generatePlan(input({ seed: "a" }));
    const plan = generatePlan(input({ seed: "b", carried: [{ ...first, status: "postponed" }] }));
    expect(plan[0]).toMatchObject({ id: first.id, status: "planned", carried: true });
  });
  it("suggests replacements that are not in the plan", () => {
    const plan = generatePlan(input());
    const ids = new Set(plan.map((p) => p.id));
    const others = alternatives(input(), plan[0], plan);
    expect(others.length).toBeGreaterThan(3);
    expect(others.some((o) => ids.has(o.id))).toBe(false);
  });
});
