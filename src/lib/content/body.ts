import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
import { getLesson } from "./index";

/** The Markdown of a lesson. Pages are static, so this runs only while the app is being built. */
export async function lessonBody(id: string, lang?: "uk"): Promise<string | null> {
  const lesson = getLesson(id);
  if (!lesson) return null;
  const file = path.join(process.cwd(), "content", ...(lang ? [lang] : []), lesson.domain, `${lesson.id}.md`);
  try {
    return matter(await fs.readFile(file, "utf8")).content;
  } catch (e) {
    if (lang && (e as NodeJS.ErrnoException).code === "ENOENT") return null; // not translated
    throw e;
  }
}
