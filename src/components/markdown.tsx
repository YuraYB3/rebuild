"use client";
import Link from "next/link";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Note } from "@/lib/db/types";
import { cn } from "@/lib/utils";

/** Rendered user Markdown. Raw HTML is not rendered. [[Title]] links to the note with that title. */
export function UserMarkdown({ children, notes = [], className, interactiveTasks }: { children: string; notes?: Note[]; className?: string; interactiveTasks?: boolean }) {
  const byTitle = new Map(notes.map((n) => [n.title.trim().toLowerCase(), n.id]));
  const text = children.replace(/\[\[([^\]\n]+)\]\]/g, (whole, title: string) => {
    const id = byTitle.get(title.trim().toLowerCase());
    return id ? `[${title}](/library?tab=notes&note=${encodeURIComponent(id)})` : whole;
  });
  return (
    <div className={cn("reading reading-sm", className)}>
      <Markdown
        remarkPlugins={[remarkGfm]}
        components={{
          // Ticking is handled by the note editor, which owns the text.
          input: ({ checked }) => <input type="checkbox" checked={!!checked} readOnly disabled={!interactiveTasks} />,
          a: ({ href = "", children: label }) =>
            href.startsWith("/") ? <Link href={href}>{label}</Link> : <a href={href} target="_blank" rel="noreferrer">{label}</a>,
        }}
      >
        {text}
      </Markdown>
    </div>
  );
}
