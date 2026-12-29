"use client";
import { useMemo, useSyncExternalStore } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { LESSONS } from "@/lib/content";
import { all, DEFAULT_PROFILE, table } from "@/lib/db/repo";
import type { LessonProgress, Profile, SyncedTables, TableName } from "@/lib/db/types";
import { toDay, type Day } from "@/lib/dates";
import type { Activity } from "@/lib/stats";

/** Live rows of a table, without deleted ones. Undefined while the first read is running. */
export function useRows<K extends TableName>(name: K): SyncedTables[K][] | undefined {
  return useLiveQuery(() => all(name), [name]);
}

/** One live row. Undefined while loading, null when there is none. */
export function useRow<K extends TableName>(name: K, id: string | null): SyncedTables[K] | null | undefined {
  return useLiveQuery(async () => {
    const row = id ? await table(name).get(id) : null;
    return row && !row.deletedAt ? row : null;
  }, [name, id]);
}

export function useProfile(): Omit<Profile, "id" | "createdAt" | "updatedAt" | "deletedAt" | "dirty"> & { loaded: boolean } {
  const row = useRow("profile", "me");
  return { ...DEFAULT_PROFILE, ...(row ?? {}), loaded: row !== undefined };
}

export function useProgressMap(): Map<string, LessonProgress> | undefined {
  const rows = useRows("lessonProgress");
  return useMemo(() => rows && new Map(rows.map((r) => [r.id, r])), [rows]);
}

/** Everything the statistics need. Undefined until all of it has been read. */
export function useActivity(): Activity | undefined {
  const progress = useRows("lessonProgress");
  const sessions = useRows("sessions");
  const vocab = useRows("vocab");
  const reviews = useRows("reviews");
  const reflections = useRows("reflections");
  const notes = useRows("notes");
  const media = useRows("media");
  return useMemo(() => {
    if (!progress || !sessions || !vocab || !reviews || !reflections || !notes || !media) return undefined;
    return { lessons: LESSONS, progress, sessions, vocab, reviews, reflections, notes: notes.filter((n) => !n.id.startsWith("seed-")), media };
  }, [progress, sessions, vocab, reviews, reflections, notes, media]);
}

const subscribeToDay = (onChange: () => void) => {
  const timer = setInterval(onChange, 30_000);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", onChange);
  };
};
/** Today in the user's time zone. Null on the server, and correct after midnight in an open tab. */
export function useToday(): Day | null {
  return useSyncExternalStore(subscribeToDay, () => toDay(), () => null);
}

export function useOnline(): boolean {
  return useSyncExternalStore(
    (on) => {
      window.addEventListener("online", on);
      window.addEventListener("offline", on);
      return () => {
        window.removeEventListener("online", on);
        window.removeEventListener("offline", on);
      };
    },
    () => navigator.onLine,
    () => true,
  );
}
