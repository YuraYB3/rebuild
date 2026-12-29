import { db, TABLE_NAMES } from "@/lib/db";
import { notifyLocalWrite } from "@/lib/db/repo";
import type { SyncedRow, TableName } from "@/lib/db/types";
import { toDay } from "@/lib/dates";
import { tr } from "@/lib/i18n";

export interface Backup {
  app: "rebuild";
  version: 1;
  exportedAt: string;
  tables: Partial<Record<TableName, SyncedRow[]>>;
}

export async function createBackup(): Promise<Backup> {
  const tables: Backup["tables"] = {};
  for (const n of TABLE_NAMES) tables[n] = await db.table<SyncedRow>(n).filter((r) => !r.deletedAt).toArray();
  return { app: "rebuild", version: 1, exportedAt: new Date().toISOString(), tables };
}

export const countRows = (b: Backup) => Object.values(b.tables).reduce((n, rows) => n + (rows?.length ?? 0), 0);

const isIso = (v: unknown) => typeof v === "string" && !Number.isNaN(Date.parse(v));

/** Checks a file before anything is written. Throws an error that can be shown as it is. */
export function parseBackup(text: string): Backup {
  let data: Backup;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(tr("This file isn't valid JSON, so nothing was changed."));
  }
  if (data?.app !== "rebuild" || typeof data.tables !== "object" || !data.tables) throw new Error(tr("This isn't a RE:BUILD backup, so nothing was changed."));
  if (data.version !== 1) throw new Error(tr("This backup comes from a newer version of RE:BUILD. Update the app first."));
  for (const n of TABLE_NAMES) {
    const rows = data.tables[n] ?? [];
    if (!Array.isArray(rows) || rows.some((r) => !r || typeof r.id !== "string" || !isIso(r.createdAt) || !isIso(r.updatedAt)))
      throw new Error(tr("The “{0}” part of this backup is damaged, so nothing was changed.", n));
  }
  return data;
}

/**
 * merge: keeps the newer version of each item.
 * replace: makes the device, and then the cloud, match the backup.
 */
export async function importBackup(backup: Backup, how: "merge" | "replace") {
  const tables = TABLE_NAMES.map((n) => db.table<SyncedRow, string>(n));
  const now = new Date().toISOString();
  let written = 0;
  await db.transaction("rw", tables, async () => {
    for (const [i, name] of TABLE_NAMES.entries()) {
      const t = tables[i];
      const incoming = backup.tables[name] ?? [];
      const current = new Map((await t.toArray()).map((r) => [r.id, r]));
      const put: SyncedRow[] = [];
      if (how === "replace") {
        const keep = new Set(incoming.map((r) => r.id));
        for (const r of current.values()) if (!keep.has(r.id) && !r.deletedAt) put.push({ ...r, deletedAt: now, updatedAt: now, dirty: 1 });
        for (const r of incoming) put.push({ ...r, deletedAt: null, updatedAt: now, dirty: 1 });
      } else {
        for (const r of incoming) {
          const mine = current.get(r.id);
          if (!mine || r.updatedAt > mine.updatedAt) put.push({ ...r, deletedAt: r.deletedAt ?? null, dirty: 1 });
        }
      }
      await t.bulkPut(put);
      written += put.length;
    }
  });
  notifyLocalWrite();
  return written;
}

const KEEP = 7;

/** One restore point per day of use, kept on the device. */
export async function dailySnapshot() {
  const last = await db.snapshots.orderBy("id").last();
  if (last && toDay(new Date(last.createdAt)) === toDay()) return;
  await takeSnapshot();
}

export async function takeSnapshot() {
  const backup = await createBackup();
  await db.snapshots.add({ createdAt: backup.exportedAt, rows: countRows(backup), json: JSON.stringify(backup) });
  const ids = (await db.snapshots.orderBy("id").primaryKeys()) as number[];
  await db.snapshots.bulkDelete(ids.slice(0, Math.max(0, ids.length - KEEP)));
}
