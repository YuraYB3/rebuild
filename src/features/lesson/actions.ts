import { create, patch, table } from "@/lib/db/repo";
import { review, type RatingValue } from "@/lib/srs";
import { toDay } from "@/lib/dates";

const progress = (id: string) => table("lessonProgress").get(id);

export async function openLesson(id: string) {
  const p = await progress(id);
  await patch("lessonProgress", id, { openedAt: new Date().toISOString(), ...(!p || p.status === "untouched" ? { status: "in_progress" as const } : {}) });
}

/** Completing a lesson puts it into the review queue. The first review comes after a few days. */
export async function completeLesson(id: string) {
  const p = await progress(id);
  if (p?.status === "completed") return;
  const srs = p?.srs ?? review(null, 3);
  await patch("lessonProgress", id, { status: "completed", completedAt: new Date().toISOString(), srs, dueAt: srs.due });
}

export async function reopenLesson(id: string) {
  await patch("lessonProgress", id, { status: "in_progress", completedAt: null, srs: null, dueAt: null, track: "learn" });
}

/** “I already know this”: nothing to learn, but due for a check today. */
export async function markKnown(id: string) {
  await patch("lessonProgress", id, { track: "refresh", status: "completed", completedAt: new Date().toISOString(), srs: null, dueAt: new Date().toISOString() });
}

export async function rateLesson(id: string, rating: RatingValue) {
  const srs = review((await progress(id))?.srs ?? null, rating);
  await patch("lessonProgress", id, { srs, dueAt: srs.due });
  await create("reviews", { kind: "lesson", refId: id, rating, day: toDay() });
}

export async function rateWord(id: string, rating: RatingValue) {
  const card = await table("vocab").get(id);
  if (!card) return;
  const srs = review(card.srs, rating);
  await patch("vocab", id, { srs, dueAt: srs.due, firstReviewedAt: card.firstReviewedAt ?? new Date().toISOString() });
  await create("reviews", { kind: "vocab", refId: id, rating, day: toDay() });
}
