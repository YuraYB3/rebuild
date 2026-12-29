import { type Table } from "dexie";
import { db, TABLE_NAMES } from "./index";
import type { SyncedRow, SyncedTables, TableName } from "./types";

type Fields<T extends SyncedRow> = Omit<T, keyof SyncedRow>;

const listeners = new Set<() => void>();
/** Called after every local write. The sync engine uses it to schedule an upload. */
export function onLocalWrite(fn: () => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}
export const notifyLocalWrite = () => listeners.forEach((fn) => fn());

export function table<K extends TableName>(name: K): Table<SyncedTables[K], string> {
  return db.table(name);
}

export const newId = () => crypto.randomUUID();

/** Defaults for rows that are created on first use, such as progress on a lesson. */
const DEFAULTS: { [K in TableName]?: Fields<SyncedTables[K]> } = {
  profile: { name: "", recoveryStart: null, recoveryTarget: null, weeklyGoalMinutes: 300, preferredMinutes: 25, defaultMode: "normal" },
  lessonProgress: { track: "learn", status: "untouched", bookmarked: false, openedAt: null, completedAt: null, quizScore: null, note: "", srs: null, dueAt: null },
};
export const DEFAULT_PROFILE = DEFAULTS.profile!;

export async function create<K extends TableName>(name: K, fields: Fields<SyncedTables[K]>, id: string = newId()): Promise<SyncedTables[K]> {
  const now = new Date().toISOString();
  const row = { ...fields, id, createdAt: now, updatedAt: now, deletedAt: null, dirty: 1 } as unknown as SyncedTables[K];
  await table(name).put(row);
  notifyLocalWrite();
  return row;
}

/** Changes a row. Creates it from the table's defaults when it does not exist yet. */
export async function patch<K extends TableName>(name: K, id: string, changes: Partial<Fields<SyncedTables[K]>>): Promise<void> {
  const t = table(name);
  await db.transaction("rw", t, async () => {
    const now = new Date().toISOString();
    const current = await t.get(id);
    const base = current && !current.deletedAt ? current : DEFAULTS[name] ? { ...DEFAULTS[name], id, createdAt: now } : null;
    if (!base) return;
    await t.put({ ...base, ...changes, updatedAt: now, deletedAt: null, dirty: 1 } as unknown as SyncedTables[K]);
  });
  notifyLocalWrite();
}

/** Deletes are kept as marked rows, so that other devices learn about them. */
export async function remove(name: TableName, id: string): Promise<void> {
  const now = new Date().toISOString();
  await table(name).update(id, { deletedAt: now, updatedAt: now, dirty: 1 });
  notifyLocalWrite();
}

export async function restore(name: TableName, id: string): Promise<void> {
  await table(name).update(id, { deletedAt: null, updatedAt: new Date().toISOString(), dirty: 1 });
  notifyLocalWrite();
}

export async function all<K extends TableName>(name: K): Promise<SyncedTables[K][]> {
  return table(name).filter((r) => !r.deletedAt).toArray();
}

export async function pendingCount(): Promise<number> {
  const counts = await Promise.all(TABLE_NAMES.map((n) => db.table(n).where("dirty").equals(1).count()));
  return counts.reduce((a, b) => a + b, 0);
}
