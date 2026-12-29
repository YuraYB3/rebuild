import Dexie, { type Table } from "dexie";
import type { Recording, Snapshot, SyncedTables, TableName } from "./types";

export const TABLE_NAMES = [
  "profile",
  "lessonProgress",
  "sessions",
  "notes",
  "highlights",
  "vocab",
  "reviews",
  "media",
  "reflections",
  "plans",
  "achievements",
] as const satisfies readonly TableName[];

/**
 * The device copy of everything. The interface reads and writes only here, which is what makes
 * the app work offline. `lib/sync` mirrors it to Supabase.
 */
export class RebuildDB extends Dexie {
  profile!: Table<SyncedTables["profile"], string>;
  lessonProgress!: Table<SyncedTables["lessonProgress"], string>;
  sessions!: Table<SyncedTables["sessions"], string>;
  notes!: Table<SyncedTables["notes"], string>;
  highlights!: Table<SyncedTables["highlights"], string>;
  vocab!: Table<SyncedTables["vocab"], string>;
  reviews!: Table<SyncedTables["reviews"], string>;
  media!: Table<SyncedTables["media"], string>;
  reflections!: Table<SyncedTables["reflections"], string>;
  plans!: Table<SyncedTables["plans"], string>;
  achievements!: Table<SyncedTables["achievements"], string>;
  /** Device-only tables. */
  meta!: Table<{ key: string; value: unknown }, string>;
  snapshots!: Table<Snapshot, number>;
  recordings!: Table<Recording, number>;

  constructor(name = "rebuild") {
    super(name);
    this.version(1).stores({
      profile: "id, dirty",
      lessonProgress: "id, dirty",
      sessions: "id, dirty, day",
      notes: "id, dirty",
      highlights: "id, dirty, lessonId",
      vocab: "id, dirty",
      reviews: "id, dirty, day",
      media: "id, dirty",
      reflections: "id, dirty",
      plans: "id, dirty",
      achievements: "id, dirty",
      meta: "key",
      snapshots: "++id",
      recordings: "++id",
    });
  }
}

export const db = new RebuildDB();

export async function getMeta<T>(key: string): Promise<T | undefined> {
  return (await db.meta.get(key))?.value as T | undefined;
}
export async function setMeta(key: string, value: unknown) {
  await db.meta.put({ key, value });
}
