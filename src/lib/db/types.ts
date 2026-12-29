import type { Card } from "ts-fsrs";
import type { Domain } from "@/lib/domains";
import type { Day } from "@/lib/dates";

/** Fields every synced row carries. `dirty` stays on the device. */
export interface SyncedRow {
  id: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  /** 1 while the row still has to be sent to the cloud. */
  dirty: 0 | 1;
  /** `updatedAt` of the version this device last had in common with the cloud. Used to detect conflicts. */
  base?: string | null;
}

/** ts-fsrs card with its dates stored as ISO strings. */
export type SrsState = Omit<Card, "due" | "last_review"> & { due: string; last_review: string | null };

export type EnergyMode = "low" | "normal" | "high";

export interface Profile extends SyncedRow {
  name: string;
  recoveryStart: Day | null;
  recoveryTarget: Day | null;
  weeklyGoalMinutes: number;
  preferredMinutes: number;
  defaultMode: EnergyMode;
}

export interface LessonProgress extends SyncedRow {
  /** `learn` is new material, `refresh` is something already known. */
  track: "learn" | "refresh";
  status: "untouched" | "in_progress" | "completed";
  bookmarked: boolean;
  openedAt: string | null;
  completedAt: string | null;
  /** 0..1, best result of the knowledge check. */
  quizScore: number | null;
  note: string;
  srs: SrsState | null;
  dueAt: string | null;
}

export interface Session extends SyncedRow {
  domain: Domain;
  title: string;
  lessonId: string | null;
  minutes: number;
  day: Day;
  startedAt: string;
}

export interface Note extends SyncedRow {
  title: string;
  body: string;
  category: string;
  tags: string[];
  linkedNoteIds: string[];
  lessonIds: string[];
  pinned: boolean;
}

export interface Highlight extends SyncedRow {
  lessonId: string;
  quote: string;
  comment: string;
}

export interface VocabCard extends SyncedRow {
  term: string;
  definition: string;
  translation: string;
  example: string;
  topic: string;
  note: string;
  srs: SrsState | null;
  dueAt: string | null;
  firstReviewedAt: string | null;
}

export interface Review extends SyncedRow {
  kind: "vocab" | "lesson";
  refId: string;
  /** 1 Again, 2 Hard, 3 Good, 4 Easy */
  rating: number;
  day: Day;
}

export type MediaKind = "book" | "podcast" | "documentary" | "film" | "video" | "article";
export type MediaStatus = "want" | "in_progress" | "completed";

export interface MediaEntry extends SyncedRow {
  kind: MediaKind;
  title: string;
  creator: string;
  category: string;
  status: MediaStatus;
  rating: number | null;
  review: string;
  notes: string;
  takeaways: string;
  url: string;
  lessonIds: string[];
}

export interface Reflection extends SyncedRow {
  day: Day;
  learned: string;
  interesting: string;
  next: string;
  /** 1..5 */
  feeling: number | null;
}

export type ActivityKind = "lesson" | "vocab" | "review" | "speaking" | "writing" | "discovery" | "reading";

export interface PlanItem {
  id: string;
  kind: ActivityKind;
  domain: Domain;
  title: string;
  lessonId: string | null;
  href: string;
  minutes: number;
  status: "planned" | "done" | "postponed";
  carried?: boolean;
}

export interface Plan extends SyncedRow {
  day: Day;
  mode: EnergyMode;
  items: PlanItem[];
}

export interface AchievementUnlock extends SyncedRow {
  unlockedAt: string;
}

export interface SyncedTables {
  profile: Profile;
  lessonProgress: LessonProgress;
  sessions: Session;
  notes: Note;
  highlights: Highlight;
  vocab: VocabCard;
  reviews: Review;
  media: MediaEntry;
  reflections: Reflection;
  plans: Plan;
  achievements: AchievementUnlock;
}
export type TableName = keyof SyncedTables;

export interface Snapshot {
  id?: number;
  createdAt: string;
  rows: number;
  json: string;
}

export interface Recording {
  id?: number;
  createdAt: string;
  prompt: string;
  seconds: number;
  blob: Blob;
}
