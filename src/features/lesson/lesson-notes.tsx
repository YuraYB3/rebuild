"use client";
import Link from "next/link";
import { useState } from "react";
import { UserMarkdown } from "@/components/markdown";
import { SectionTitle } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { useAutosave } from "@/hooks/use-autosave";
import { useRows } from "@/hooks/use-data";
import { patch } from "@/lib/db/repo";
import { tr } from "@/lib/i18n";

export function LessonNotes({ lessonId, value }: { lessonId: string; value: string | undefined }) {
  const [reading, setReading] = useState(false);
  const notes = useRows("notes");
  const text = useAutosave(value, (note) => patch("lessonProgress", lessonId, { note }));
  const linked = notes?.filter((n) => n.lessonIds.includes(lessonId)) ?? [];
  return (
    <section>
      <SectionTitle className="mb-2" action={text.value.trim() && <Button variant="ghost" size="sm" onClick={() => setReading(!reading)}>{reading ? tr("Edit") : tr("Preview")}</Button>}>
        {tr("Your notes")}
      </SectionTitle>
      {reading && text.value.trim() ? (
        <UserMarkdown notes={notes}>{text.value}</UserMarkdown>
      ) : (
        <Textarea aria-label={tr("Your notes on this lesson")} placeholder={tr("What would you tell a friend about this? Markdown works.")} className="min-h-32" disabled={value === undefined} value={text.value} onChange={(e) => text.onChange(e.target.value)} onBlur={() => void text.flush()} />
      )}
      <p className="mt-1.5 text-xs text-muted-foreground" aria-live="polite">{text.saving ? tr("Saving…") : text.value ? tr("Saved") : ""}</p>
      {linked.length > 0 && (
        <ul className="mt-2 space-y-1">
          {linked.map((n) => <li key={n.id}><Link className="text-sm text-muted-foreground underline decoration-input underline-offset-4 hover:text-foreground" href={`/library?tab=notes&note=${encodeURIComponent(n.id)}`}>{n.title || tr("Untitled")}</Link></li>)}
        </ul>
      )}
    </section>
  );
}
