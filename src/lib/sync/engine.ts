import type { SupabaseClient } from "@supabase/supabase-js";
import type { RebuildDB } from "@/lib/db";
import type { SyncedRow, TableName } from "@/lib/db/types";
import { resolveConflict } from "./merge";
import { fromRemote, REMOTE_TABLE, toRemote } from "./mapping";

const TABLES = Object.keys(REMOTE_TABLE) as TableName[];
const PAGE = 500;
/** Look back a little, for rows whose transaction finished after a later one was read. */
const OVERLAP_MS = 10_000;

export class SyncError extends Error {
  constructor(
    message: string,
    readonly kind: "network" | "auth" | "schema" | "other",
  ) {
    super(message);
  }
}

function toSyncError(e: { message: string; code?: string }, status?: number): SyncError {
  if (status === 401 || e.code === "PGRST301" || e.code === "PGRST303") return new SyncError(e.message, "auth");
  if (e.code === "PGRST205" || e.code === "42P01") return new SyncError(e.message, "schema");
  if (!status || /fetch|network/i.test(e.message)) return new SyncError(e.message, "network");
  return new SyncError(e.message, "other");
}

/** Sends local changes. A row edited while it was on its way stays marked for the next run. */
export async function push(db: RebuildDB, client: SupabaseClient, userId: string) {
  let sent = 0;
  for (const name of TABLES) {
    const local = db.table<SyncedRow, string>(name);
    const rows = await local.where("dirty").equals(1).toArray();
    for (let i = 0; i < rows.length; i += PAGE) {
      const batch = rows.slice(i, i + PAGE);
      const { error, status } = await client.from(REMOTE_TABLE[name]).upsert(batch.map((r) => toRemote(r, userId)), { onConflict: "user_id,id" });
      if (error) throw toSyncError(error, status);
      await db.transaction("rw", local, async () => {
        const now = await local.bulkGet(batch.map((r) => r.id));
        await local.bulkPut(now.flatMap((r, j) => (r && r.updatedAt === batch[j].updatedAt ? [{ ...r, dirty: 0 as const, base: r.updatedAt }] : r ? [{ ...r, base: batch[j].updatedAt }] : [])));
      });
      sent += batch.length;
    }
  }
  return sent;
}

/** Fetches what changed since the last run. Runs before `push`, so that conflicts are settled here. */
export async function pull(db: RebuildDB, client: SupabaseClient, userId: string) {
  let received = 0;
  for (const name of TABLES) {
    const local = db.table<SyncedRow, string>(name);
    const key = `cursor:${name}`;
    let cursor = ((await db.meta.get(key))?.value as string | undefined) ?? "1970-01-01T00:00:00Z";
    const since = new Date(Math.max(0, new Date(cursor).getTime() - OVERLAP_MS)).toISOString();
    for (let from = 0; ; from += PAGE) {
      const { data, error, status } = await client
        .from(REMOTE_TABLE[name])
        .select("*")
        .eq("user_id", userId)
        .gte("synced_at", since)
        .order("synced_at")
        .order("id")
        .range(from, from + PAGE - 1);
      if (error) throw toSyncError(error, status);
      const incoming = data.map((r) => fromRemote(r) as unknown as SyncedRow);
      await db.transaction("rw", local, async () => {
        const mine = await local.bulkGet(incoming.map((r) => r.id));
        await local.bulkPut(
          incoming.flatMap((remote, i) => {
            const here = mine[i];
            if (!here || here.dirty === 0) return [remote];
            // Only this device has changed the row. The next push sends it.
            if (here.base === remote.updatedAt || here.updatedAt === remote.updatedAt) return [];
            return resolveConflict(name, here, remote);
          }),
        );
      });
      if (data.length) cursor = data[data.length - 1].synced_at as string;
      received += data.length;
      if (data.length < PAGE) break;
    }
    await db.meta.put({ key, value: cursor });
  }
  return received;
}
