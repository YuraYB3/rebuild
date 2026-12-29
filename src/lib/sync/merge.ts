import type { LessonProgress, Note, Plan, SyncedRow, TableName } from "@/lib/db/types";

const STATUS = { untouched: 0, in_progress: 1, completed: 2 } as const;

/**
 * The same row was changed here and on another device. The newer edit wins, except where that would
 * lose something the person can't easily get back.
 * Returns the rows to store on this device.
 */
export function resolveConflict(table: TableName, here: SyncedRow, remote: SyncedRow, now = new Date().toISOString()): SyncedRow[] {
  const [newer, older] = here.updatedAt >= remote.updatedAt ? [here, remote] : [remote, here];
  const merged = (row: SyncedRow): SyncedRow => ({ ...row, updatedAt: now, dirty: 1, base: remote.updatedAt });

  // Settings typed in before the first sign-in on a new device must not replace the account's own.
  if (table === "profile" && !here.base) return [remote];

  if (table === "lessonProgress") {
    const [n, o] = [newer, older] as LessonProgress[];
    const reviewed = (p: LessonProgress) => p.srs?.last_review ?? "";
    const srs = reviewed(o) > reviewed(n) ? o : n;
    const status = STATUS[o.status] > STATUS[n.status] ? o.status : n.status;
    return [
      merged({
        ...n,
        status,
        completedAt: n.completedAt ?? o.completedAt,
        quizScore: n.quizScore === null && o.quizScore === null ? null : Math.max(n.quizScore ?? 0, o.quizScore ?? 0),
        note: n.note || o.note,
        srs: srs.srs,
        dueAt: srs.dueAt,
      } as LessonProgress),
    ];
  }

  if (table === "plans") {
    const [n, o] = [newer, older] as Plan[];
    const done = new Set(o.items.filter((i) => i.status === "done").map((i) => i.id));
    return [merged({ ...n, items: n.items.map((i) => (done.has(i.id) ? { ...i, status: "done" } : i)) } as Plan)];
  }

  if (table === "notes") {
    const [n, o] = [newer, older] as Note[];
    if (!o.deletedAt && o.body.trim() && o.body !== n.body) {
      const copy: Note = { ...o, id: `${o.id}-copy-${Date.parse(o.updatedAt)}`, title: `${o.title || "Untitled"} (other version)`, pinned: false, updatedAt: now, dirty: 1, base: null };
      return [newer === here ? { ...here, base: remote.updatedAt } : remote, copy];
    }
  }

  return [newer === here ? { ...here, base: remote.updatedAt } : remote];
}
