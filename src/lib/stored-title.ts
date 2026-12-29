import { getLesson } from "@/lib/content";
import { tr } from "@/lib/i18n";

/** Plans and sessions keep their English title. This gives it in the language in use now. Own titles stay as typed. */
export function storedTitle({ title, lessonId }: { title: string; lessonId: string | null }) {
  const lesson = getLesson(lessonId);
  if (lesson) return lesson.title;
  const n = /^(?:Refresh|Review) (\d+) /.exec(title)?.[1];
  if (n && title.startsWith("Refresh")) return tr("Refresh {0} concepts you know", n);
  if (n && title.endsWith("English words")) return tr("Review {0} English words", n);
  return tr(title);
}
