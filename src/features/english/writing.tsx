"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { NotebookPen } from "lucide-react";
import { UserMarkdown } from "@/components/markdown";
import { SectionTitle } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Textarea, Input } from "@/components/ui/input";
import { SelectField } from "@/components/ui/select";
import { CORRECTIONS, PHRASINGS, WRITING } from "@/data/english-practice";
import { create } from "@/lib/db/repo";

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const plain = (s: string) => s.toLowerCase().replace(/[’‘]/g, "'").replace(/\b(\w+)'ve\b/g, "$1 have").replace(/\b(\w+)'ll\b/g, "$1 will").replace(/\bi'm\b/g, "i am").replace(/n't\b/g, " not").replace(/[^a-z' ]/g, " ").replace(/\s+/g, " ").trim();

export function Writing() {
  return (
    <div className="grid gap-14">
      <ShortWriting />
      <div className="grid gap-x-10 gap-y-14 lg:grid-cols-2"><Corrections /><Phrasing /></div>
    </div>
  );
}

function ShortWriting() {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [text, setText] = useState("");
  const [shown, setShown] = useState(false);
  const task = WRITING[index];
  const save = async () => {
    const note = await create("notes", { title: `Writing: ${task.title}`, body: `*${task.task}*\n\n${text.trim()}\n`, category: "Writing", tags: ["english", "writing"], linkedNoteIds: [], lessonIds: [], pinned: false });
    router.push(`/library?tab=notes&note=${note.id}`);
  };
  return (
    <section>
      <SectionTitle action={<SelectField label="Exercise" value={String(index)} onChange={(v) => { setIndex(Number(v)); setShown(false); setText(""); }} options={WRITING.map((w, i) => ({ value: String(i), label: w.title }))} />}>Short writing</SectionTitle>
      <p className="mb-3 max-w-2xl font-reading text-lg">{task.task}</p>
      <Textarea aria-label="Your text" className="min-h-44 font-reading text-[17px] md:text-[17px]" value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a first version without stopping. Polish it afterwards." />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="mr-auto text-[13px] text-muted-foreground">{words(text)} words</span>
        <Button variant="outline" onClick={() => setShown(!shown)}>{shown ? "Hide the example" : "Check and compare"}</Button>
        <Button disabled={words(text) < 3} onClick={() => void save()}><NotebookPen />Save to notes</Button>
      </div>
      {shown && (
        <div className="mt-6 grid gap-8 border-t pt-6 md:grid-cols-[15rem_minmax(0,1fr)]">
          <div><h3 className="mb-2 text-[13px] text-muted-foreground">Look at your text again</h3><ul className="space-y-2 text-sm">{task.checklist.map((c) => <li key={c}><label className="flex gap-2.5"><input type="checkbox" className="mt-0.5 size-4 accent-(--ring)" />{c}</label></li>)}</ul></div>
          <div><h3 className="mb-2 text-[13px] text-muted-foreground">One way to do it</h3><UserMarkdown>{task.model}</UserMarkdown></div>
        </div>
      )}
    </section>
  );
}

function Corrections() {
  const [at, setAt] = useState(0);
  const [value, setValue] = useState("");
  const [shown, setShown] = useState(false);
  const c = CORRECTIONS[at];
  const right = useMemo(() => plain(value) === plain(c.right), [value, c]);
  const next = () => { setAt((at + 1) % CORRECTIONS.length); setValue(""); setShown(false); };
  return (
    <section>
      <SectionTitle action={<span className="text-[13px] tabular-nums text-muted-foreground">{at + 1} of {CORRECTIONS.length}</span>}>Find the mistake</SectionTitle>
      <p className="mb-3 font-reading text-xl">{c.wrong}</p>
      <form onSubmit={(e) => { e.preventDefault(); if (shown) next(); else setShown(true); }}>
        <Input aria-label="Your corrected sentence" value={value} onChange={(e) => setValue(e.target.value)} placeholder="Write it correctly" disabled={shown} autoComplete="off" autoCorrect="off" spellCheck={false} />
        {shown && (
          <div className="mt-4 border-l-2 border-english pl-4" aria-live="polite">
            <p className="text-[13px] text-muted-foreground">{right ? "Exactly." : value.trim() ? "Compare with this version" : "The correct version"}</p>
            <p className="mt-0.5 font-reading text-lg">{c.right}</p>
            <p className="mt-1.5 text-sm text-muted-foreground">{c.why}</p>
          </div>
        )}
        <Button type="submit" className="mt-4" variant={shown ? "default" : "secondary"}>{shown ? "Next sentence" : "Check"}</Button>
      </form>
    </section>
  );
}

function Phrasing() {
  const [at, setAt] = useState(0);
  const [shown, setShown] = useState(false);
  const p = PHRASINGS[at];
  return (
    <section>
      <SectionTitle action={<span className="text-[13px] tabular-nums text-muted-foreground">{at + 1} of {PHRASINGS.length}</span>}>Say it naturally</SectionTitle>
      <p className="font-reading text-xl">“{p.stiff}”</p>
      <p className="mb-4 mt-1 text-sm text-muted-foreground">{p.context}. How would a colleague say this?</p>
      {shown && (
        <div className="mb-4 border-l-2 border-english pl-4">
          {p.natural.map((n) => <p key={n} className="font-reading text-lg">{n}</p>)}
          <p className="mt-1.5 text-sm text-muted-foreground">{p.why}</p>
        </div>
      )}
      <Button variant={shown ? "default" : "secondary"} onClick={() => { if (shown) setAt((at + 1) % PHRASINGS.length); setShown(!shown); }}>{shown ? "Next phrase" : "Show natural versions"}</Button>
    </section>
  );
}
