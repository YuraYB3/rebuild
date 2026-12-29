import { createEmptyCard, fsrs, generatorParameters, type Card, type Grade } from "ts-fsrs";
import type { SrsState } from "@/lib/db/types";
import { tr } from "@/lib/i18n";

/**
 * Spaced repetition with the open FSRS algorithm. Short learning steps are off: a card moves in
 * whole days, so a review never asks to be reopened in ten minutes.
 */
const scheduler = fsrs(generatorParameters({ request_retention: 0.9, maximum_interval: 365, enable_fuzz: false, enable_short_term: false }));

export const RATINGS = [
  { value: 1, get label() { return tr("Forgot"); }, key: "1" },
  { value: 2, get label() { return tr("Hard"); }, key: "2" },
  { value: 3, get label() { return tr("Good"); }, key: "3" },
  { value: 4, get label() { return tr("Easy"); }, key: "4" },
] as const;
export type RatingValue = (typeof RATINGS)[number]["value"];

function revive(s: SrsState): Card {
  return { ...s, due: new Date(s.due), last_review: s.last_review ? new Date(s.last_review) : undefined } as Card;
}
function store(c: Card): SrsState {
  return { ...c, due: c.due.toISOString(), last_review: c.last_review ? c.last_review.toISOString() : null } as SrsState;
}

export function review(state: SrsState | null, rating: RatingValue, now = new Date()): SrsState {
  const card = state ? revive(state) : createEmptyCard(now);
  return store(scheduler.next(card, now, rating as Grade).card);
}

/** Days until the next review for each answer, shown on the buttons. */
export function preview(state: SrsState | null, now = new Date()): Record<RatingValue, number> {
  const days = (r: RatingValue) => Math.max(1, Math.round((new Date(review(state, r, now).due).getTime() - now.getTime()) / 86_400_000));
  return { 1: days(1), 2: days(2), 3: days(3), 4: days(4) };
}

export function intervalLabel(days: number) {
  if (days < 30) return tr("{0} d", days);
  if (days < 365) return tr("{0} mo", Math.round(days / 30));
  return tr("1 y");
}

/** Due any time today counts as due, so a session can clear the whole day. */
export function isDue(dueAt: string | null, now = new Date()) {
  if (!dueAt) return false;
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);
  return new Date(dueAt) <= end;
}
