import { describe, expect, it } from "vitest";
import { LESSONS } from "@/lib/content";
import type { Session } from "@/lib/db/types";
import { achievements, level, rhythm, timeSeries, type Activity } from "@/lib/stats";

const session = (day: string, minutes: number, domain: Session["domain"] = "flutter") => ({ id: `${day}${domain}`, day, minutes, domain }) as Session;

describe("rhythm", () => {
  it("is not broken by three rest days, but ends after four", () => {
    expect(rhythm(["2026-12-20", "2026-12-24"], "2026-12-28")).toBe(2);
    expect(rhythm(["2026-12-19", "2026-12-24"], "2026-12-28")).toBe(1);
    expect(rhythm(["2026-12-20", "2026-12-24"], "2026-12-29")).toBe(0);
    expect(rhythm([], "2026-12-29")).toBe(0);
  });
});

describe("level", () => {
  it("starts at 1 and has no gaps between levels", () => {
    expect(level(0)).toMatchObject({ level: 1, start: 0, next: 120 });
    expect(level(119).level).toBe(1);
    expect(level(120).level).toBe(2);
    expect(level(359).level).toBe(2);
    expect(level(360).level).toBe(3);
  });
});

describe("timeSeries", () => {
  it("adds minutes to the right period, across a year end", () => {
    const s = [session("2026-12-28", 20), session("2027-01-03", 10, "english"), session("2026-12-27", 5)];
    const weeks = timeSeries(s, "week", "2027-01-03");
    expect(weeks.at(-1)).toMatchObject({ period: "2026-12-28", flutter: 20, english: 10 });
    expect(weeks.at(-2)).toMatchObject({ flutter: 5 });
    expect(timeSeries(s, "month", "2027-01-03").map((r) => r.period).slice(-2)).toEqual(["2026-12-01", "2027-01-01"]);
    expect(timeSeries(s, "day", "2027-01-03")).toHaveLength(14);
  });
});

it("has unique achievements that nobody starts with", () => {
  const list = achievements({ lessons: LESSONS, progress: [], sessions: [], vocab: [], reviews: [], reflections: [], notes: [], media: [] } as Activity);
  expect(new Set(list.map((a) => a.id)).size).toBe(list.length);
  expect(list.every((a) => a.value < a.target)).toBe(true);
});
