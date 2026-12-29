import { beforeEach, describe, expect, it } from "vitest";
import { createBackup, importBackup, parseBackup, takeSnapshot } from "@/lib/backup";
import { db, TABLE_NAMES } from "@/lib/db";
import { all, create, patch, pendingCount, remove, restore } from "@/lib/db/repo";
import { ensureSeed } from "@/lib/db/seed";
import type { Note, SyncedRow } from "@/lib/db/types";
import { resolveConflict } from "@/lib/sync/merge";
import { fromRemote, toRemote } from "@/lib/sync/mapping";

const note = { title: "A", body: "text", category: "Ideas", tags: [], linkedNoteIds: [], lessonIds: [], pinned: false };
beforeEach(async () => {
  await Promise.all([...TABLE_NAMES.map((n) => db.table(n).clear()), db.meta.clear(), db.snapshots.clear()]);
});

describe("local data", () => {
  it("seeds once, without anything to upload", async () => {
    await ensureSeed();
    const words = await db.vocab.count();
    expect(words).toBeGreaterThanOrEqual(100);
    await ensureSeed();
    expect(await db.vocab.count()).toBe(words);
    expect(await pendingCount()).toBe(0);
  });
  it("creates progress from defaults, and marks changes for upload", async () => {
    await patch("lessonProgress", "dart-isolates", { bookmarked: true });
    expect(await db.lessonProgress.get("dart-isolates")).toMatchObject({ bookmarked: true, status: "untouched", dirty: 1 });
  });
  it("hides deleted rows and brings them back", async () => {
    const n = await create("notes", note);
    await remove("notes", n.id);
    expect(await all("notes")).toHaveLength(0);
    await restore("notes", n.id);
    expect(await all("notes")).toHaveLength(1);
  });
});

describe("backup", () => {
  it("survives a round trip through a file", async () => {
    await ensureSeed();
    const n = await create("notes", note);
    const text = JSON.stringify(await createBackup());
    await remove("notes", n.id);
    await create("notes", { ...note, title: "Later" });
    await importBackup(parseBackup(text), "replace");
    const titles = (await all("notes")).map((x) => x.title);
    expect(titles).toContain("A");
    expect(titles).not.toContain("Later");
  });
  it("keeps newer edits when merging", async () => {
    const n = await create("notes", note);
    const old = await createBackup();
    await new Promise((r) => setTimeout(r, 5));
    await patch("notes", n.id, { title: "Newer" });
    expect(await importBackup(old, "merge")).toBe(0);
    expect((await all("notes"))[0].title).toBe("Newer");
  });
  it("rejects files it can't read", () => {
    expect(() => parseBackup("nope")).toThrow(/valid JSON/);
    expect(() => parseBackup("{}")).toThrow(/RE:BUILD backup/);
    expect(() => parseBackup('{"app":"rebuild","version":1,"tables":{"notes":[{}]}}')).toThrow(/damaged/);
  });
  it("keeps the last seven restore points", async () => {
    for (let i = 0; i < 9; i++) await takeSnapshot();
    expect(await db.snapshots.count()).toBe(7);
  });
});

describe("sync conflicts", () => {
  const row = (over: Partial<Note>): SyncedRow => ({ ...note, id: "n", createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z", deletedAt: null, dirty: 1, base: "x", ...over }) as SyncedRow;
  it("keeps both texts when a note changed in two places", () => {
    const out = resolveConflict("notes", row({ body: "mine", updatedAt: "2026-01-02T00:00:00.000Z" }), row({ body: "theirs", dirty: 0, updatedAt: "2026-01-03T00:00:00.000Z" })) as Note[];
    expect(out.map((n) => n.body).sort()).toEqual(["mine", "theirs"]);
    expect(out.find((n) => n.body === "mine")).toMatchObject({ dirty: 1, title: "A (other version)" });
  });
  it("never turns a completed lesson back", () => {
    const p = (o: object) => ({ ...row({}), quizScore: null, note: "", srs: null, dueAt: null, completedAt: null, ...o }) as unknown as SyncedRow;
    const [out] = resolveConflict("lessonProgress", p({ status: "in_progress", updatedAt: "2026-01-05T00:00:00.000Z" }), p({ status: "completed", completedAt: "2026-01-02T00:00:00.000Z" }));
    expect(out).toMatchObject({ status: "completed", completedAt: "2026-01-02T00:00:00.000Z", dirty: 1 });
  });
  it("prefers the account's settings on a new device", () => {
    const [out] = resolveConflict("profile", row({ base: undefined, updatedAt: "2027-01-01T00:00:00.000Z" }), row({ title: "cloud", dirty: 0 }));
    expect(out).toMatchObject({ title: "cloud" });
  });
  it("maps names both ways and normalises times", () => {
    const remote = toRemote({ id: "n", updatedAt: "2026-01-01T00:00:00.000Z", linkedNoteIds: ["a"], dirty: 1, base: "x" }, "u");
    expect(remote).toEqual({ user_id: "u", id: "n", updated_at: "2026-01-01T00:00:00.000Z", linked_note_ids: ["a"] });
    expect(fromRemote({ ...remote, updated_at: "2026-01-01T02:00:00+02:00", synced_at: "x" })).toEqual({ id: "n", updatedAt: "2026-01-01T00:00:00.000Z", linkedNoteIds: ["a"], dirty: 0, base: "2026-01-01T00:00:00.000Z" });
  });
});
