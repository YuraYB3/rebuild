"use client";
import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronRight, Mic, Shuffle, Square, Trash2, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Panel, SectionTitle } from "@/components/page";
import { DIALOGUES, SPEAKING } from "@/data/english-practice";
import { useToday } from "@/hooks/use-data";
import { startSession, useActiveSession } from "@/features/session/store";
import { diffDays } from "@/lib/dates";
import { db } from "@/lib/db";
import { speak } from "@/lib/speech";
import { lang, tr } from "@/lib/i18n";

export function Speaking() {
  const today = useToday();
  const [shift, setShift] = useState(0);
  const session = useActiveSession();
  const n = SPEAKING.length;
  const prompt = SPEAKING[(((today ? diffDays(today, "2026-01-01") * 7 : 0) + shift) % n + n) % n];
  return (
    <div className="grid gap-12">
      <section>
        <SectionTitle action={<Button variant="ghost" size="sm" onClick={() => setShift(shift + 1)}><Shuffle />{tr("Another prompt")}</Button>}>{tr("Today's prompt")}</SectionTitle>
        <Panel className="p-6 sm:p-8">
          <p className="text-[13px] text-muted-foreground">{prompt.kind}</p>
          <p className="mt-2 font-reading text-2xl leading-snug">{prompt.text}</p>
          <p className="mt-5 text-[13px] text-muted-foreground">{tr("Phrases that may help")}</p>
          <ul className="mt-1.5 flex flex-wrap gap-1.5">{prompt.hints.map((h) => <li key={h} className="rounded-md border px-2.5 py-1 text-sm">{h}</li>)}</ul>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <Recorder prompt={prompt.text} />
            {!session && <Button variant="outline" onClick={() => startSession({ title: "Speaking practice", domain: "english", href: "/english?tab=speaking", targetMinutes: 10 })}>{tr("Start a 10-minute session")}</Button>}
          </div>
        </Panel>
        <Recordings />
      </section>
      <section>
        <SectionTitle>{tr("Situations")}</SectionTitle>
        <p className="mb-4 max-w-2xl text-sm text-muted-foreground">{tr("Read their line, or listen to it. Answer aloud. Then compare with one possible answer.")}</p>
        <div className="divide-y rounded-lg border bg-card">{DIALOGUES.map((d) => <Situation key={d.id} dialogue={d} />)}</div>
      </section>
    </div>
  );
}

function Situation({ dialogue }: { dialogue: (typeof DIALOGUES)[number] }) {
  const [turn, setTurn] = useState(0);
  const [shown, setShown] = useState(false);
  const last = turn === dialogue.turns.length - 1;
  return (
    <details className="group">
      <summary className="flex cursor-pointer list-none items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
        <ChevronRight className="size-4 text-muted-foreground transition-transform group-open:rotate-90" />
        <span><span className="block font-medium">{dialogue.title}</span><span className="block text-sm text-muted-foreground">{dialogue.situation}</span></span>
      </summary>
      <div className="space-y-5 px-4 pb-5 sm:pl-11">
        {dialogue.turns.slice(0, turn + 1).map((t, i) => (
          <div key={i} className="space-y-3">
            <div className="flex items-start gap-2">
              <p className="max-w-lg rounded-lg bg-muted px-4 py-2.5 font-reading text-[17px]">{t.them}</p>
              <Button variant="ghost" size="icon-sm" aria-label={tr("Listen")} onClick={() => speak(t.them)}><Volume2 /></Button>
            </div>
            {(i < turn || shown) && (
              <div className="ml-auto max-w-lg">
                <p className="rounded-lg border border-english/50 bg-english/10 px-4 py-2.5 font-reading text-[17px]">{t.model}</p>
                <p className="mt-1.5 text-[13px] text-muted-foreground">{t.tip}</p>
              </div>
            )}
          </div>
        ))}
        <div className="flex gap-2">
          {!shown ? <Button variant="secondary" onClick={() => setShown(true)}>{tr("Show a possible answer")}</Button>
            : !last ? <Button onClick={() => { setTurn(turn + 1); setShown(false); }}>{tr("Next line")}</Button>
            : <Button variant="outline" onClick={() => { setTurn(0); setShown(false); }}>{tr("Start over")}</Button>}
        </div>
      </div>
    </details>
  );
}

function Recorder({ prompt }: { prompt: string }) {
  const recorder = useRef<MediaRecorder | null>(null);
  const [since, setSince] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (since === null) return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [since]);
  useEffect(() => () => recorder.current?.stream.getTracks().forEach((t) => t.stop()), []);

  const start = async () => {
    if (!navigator.mediaDevices?.getUserMedia || !("MediaRecorder" in window)) return void toast.error(tr("This browser can't record audio."));
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return void toast.error(tr("RE:BUILD can't use the microphone"), { description: tr("Allow it in the browser's settings for this site, then try again.") });
    }
    const chunks: Blob[] = [];
    const r = new MediaRecorder(stream);
    const began = Date.now();
    r.ondataavailable = (e) => chunks.push(e.data);
    r.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      const seconds = Math.round((Date.now() - began) / 1000);
      if (seconds >= 1) await db.recordings.add({ createdAt: new Date().toISOString(), prompt, seconds, blob: new Blob(chunks, { type: r.mimeType }) });
    };
    r.start();
    recorder.current = r;
    setSince(began);
    setNow(began);
  };
  const stop = () => {
    recorder.current?.stop();
    recorder.current = null;
    setSince(null);
  };
  const s = since ? Math.max(0, Math.floor((now - since) / 1000)) : 0;
  return since ? (
    <Button variant="destructive" onClick={stop}><Square className="fill-current" />{tr("Stop")}{" "}<span className="tabular-nums">{Math.floor(s / 60)}:{String(s % 60).padStart(2, "0")}</span></Button>
  ) : (
    <Button onClick={() => void start()}><Mic />{tr("Record your answer")}</Button>
  );
}

function Recordings() {
  const rows = useLiveQuery(() => db.recordings.orderBy("id").reverse().limit(10).toArray());
  if (!rows?.length) return <p className="mt-3 text-[13px] text-muted-foreground">{tr("Recordings stay on this device. They are not uploaded or included in backups.")}</p>;
  return (
    <div className="mt-6">
      <SectionTitle className="mb-1">{tr("Voice diary")}</SectionTitle>
      <p className="mb-2 text-[13px] text-muted-foreground">{tr("Your last ten recordings. They stay on this device, and are not uploaded or included in backups.")}</p>
      <ul className="divide-y">{rows.map((r) => <RecordingRow key={r.id} id={r.id!} prompt={r.prompt} createdAt={r.createdAt} blob={r.blob} />)}</ul>
    </div>
  );
}

function RecordingRow({ id, prompt, createdAt, blob }: { id: number; prompt: string; createdAt: string; blob: Blob }) {
  const url = useMemo(() => URL.createObjectURL(blob), [blob]);
  useEffect(() => () => URL.revokeObjectURL(url), [url]);
  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      <div className="min-w-0 flex-1 basis-60"><p className="truncate text-sm">{prompt}</p><p className="text-[13px] text-muted-foreground">{new Date(createdAt).toLocaleString(lang() === "uk" ? "uk-UA" : "en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</p></div>
      <audio controls src={url} className="h-9 w-64 max-w-full" />
      <Button variant="ghost" size="icon-sm" aria-label={tr("Delete recording")} onClick={() => void db.recordings.delete(id)}><Trash2 /></Button>
    </li>
  );
}
