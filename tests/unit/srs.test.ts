import { expect, it } from "vitest";
import { isDue, preview, review } from "@/lib/srs";

const now = new Date("2026-12-29T10:00:00Z");
it("orders intervals by how well the word was known, and never repeats on the same day", () => {
  const p = preview(null, now);
  expect(p[1]).toBeGreaterThanOrEqual(1);
  expect(p[4]).toBeGreaterThan(p[3]);
  expect(p[3]).toBeGreaterThanOrEqual(p[2]);
});
it("grows the interval with each good answer", () => {
  let state = review(null, 3, now);
  let last = 0;
  for (let i = 0; i < 4; i++) {
    const due = new Date(state.due);
    const days = state.scheduled_days;
    expect(days).toBeGreaterThan(last);
    last = days;
    state = review(JSON.parse(JSON.stringify(state)), 3, due);
  }
});
it("counts anything due later today as due", () => {
  const evening = new Date(now);
  evening.setHours(23, 30);
  expect(isDue(evening.toISOString(), now)).toBe(true);
  expect(isDue(new Date(now.getTime() + 2 * 86_400_000).toISOString(), now)).toBe(false);
  expect(isDue(null, now)).toBe(false);
});
