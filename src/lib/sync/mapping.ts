import type { TableName } from "@/lib/db/types";

export const REMOTE_TABLE: Record<TableName, string> = {
  profile: "profiles",
  lessonProgress: "lesson_progress",
  sessions: "learning_sessions",
  notes: "notes",
  highlights: "highlights",
  vocab: "vocab_cards",
  reviews: "reviews",
  media: "media_entries",
  reflections: "reflections",
  plans: "daily_plans",
  achievements: "achievements",
};

const snake = (s: string) => s.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
const camel = (s: string) => s.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());

/** Only column names change. Values, including nested JSON, stay as they are. */
export function toRemote(row: object, userId: string): Record<string, unknown> {
  const out: Record<string, unknown> = { user_id: userId };
  for (const [k, v] of Object.entries(row)) if (k !== "dirty" && k !== "base") out[snake(k)] = v;
  return out;
}

const TIMESTAMP = /_at$/;

export function fromRemote(row: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { dirty: 0 };
  for (const [k, v] of Object.entries(row)) {
    if (k === "user_id" || k === "synced_at") continue;
    // Postgres returns +00:00 offsets. One format keeps text comparison of times correct.
    out[camel(k)] = TIMESTAMP.test(k) && typeof v === "string" ? new Date(v).toISOString() : v;
  }
  out.base = out.updatedAt;
  return out;
}
