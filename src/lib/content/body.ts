import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
import { getLesson } from "./index";

/** The Markdown of a lesson. Pages are static, so this runs only while the app is being built. */
export async function lessonBody(id: string): Promise<string | null> {
  const lesson = getLesson(id);
  if (!lesson) return null;
  const file = path.join(process.cwd(), "content", lesson.domain, `${lesson.id}.md`);
  return matter(await fs.readFile(file, "utf8")).content;
}
