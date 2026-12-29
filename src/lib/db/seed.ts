import { VOCAB_SEED } from "@/data/vocab";
import { MEDIA_SEED } from "@/data/media";
import { db, getMeta, setMeta } from "./index";
import type { MediaEntry, Note, VocabCard } from "./types";

/**
 * Starting content. Ids are fixed and the edit time is the epoch, so that:
 *   - two devices never create two copies of the same word;
 *   - any version edited by the user wins over the seed;
 *   - unchanged seeds are not uploaded.
 */
const EPOCH = "1970-01-01T00:00:00.000Z";
const base = { createdAt: EPOCH, updatedAt: EPOCH, deletedAt: null, dirty: 0 as const };
/** Raise this after adding words or media, and the new ones appear on existing devices. */
const SEED_VERSION = 1;

const slug = (s: string) => s.toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "");

export const vocabSeed = (): VocabCard[] =>
  Object.entries(VOCAB_SEED).flatMap(([topic, words]) =>
    words.map(([term, definition, translation, example]) => ({
      ...base, id: `seed-${slug(term)}`, topic, term, definition, translation, example, note: "", srs: null, dueAt: null, firstReviewedAt: null,
    })),
  );

const mediaSeed = (): MediaEntry[] =>
  MEDIA_SEED.map((m) => ({ ...base, ...m, id: `seed-${m.id}`, status: "want", rating: null, review: "", takeaways: "", url: "" }));

const noteSeed = (): Note[] => [
  {
    ...base, id: "seed-how-notes-work", title: "How notes work here", category: "Guide", tags: ["rebuild"], linkedNoteIds: ["seed-questions"], lessonIds: [], pinned: true,
    body: "Notes are written in **Markdown**.\n\n- Link another note with double brackets: [[Questions I want to come back to]]\n- Add tags to find notes across categories\n- Attach a note to a lesson, and it shows up there too\n- Select text in any lesson to highlight it, or to turn it into a note\n\n> Write in your own words. Putting an idea another way is where most of the learning happens.\n\nPress `Ctrl K` or `⌘ K` anywhere to search everything.",
  },
  {
    ...base, id: "seed-questions", title: "Questions I want to come back to", category: "Ideas", tags: ["questions"], linkedNoteIds: [], lessonIds: ["ship-of-theseus"], pinned: false,
    body: "- [ ] Why does time feel faster as we get older?\n- [ ] What does Impeller do differently from Skia?\n- [ ] Is there anything I believe only because everyone around me does?",
  },
];

export async function ensureSeed() {
  if ((await getMeta<number>("seedVersion")) === SEED_VERSION) return;
  await db.transaction("rw", [db.vocab, db.media, db.notes, db.meta], async () => {
    for (const [t, rows] of [[db.vocab, vocabSeed()], [db.media, mediaSeed()], [db.notes, noteSeed()]] as const) {
      const have = new Set(await t.toCollection().primaryKeys());
      await (t as typeof db.notes).bulkAdd((rows as Note[]).filter((r) => !have.has(r.id)));
    }
    await setMeta("seedVersion", SEED_VERSION);
  });
}
