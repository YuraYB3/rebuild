"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, Pause, Play } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DomainBrick } from "@/components/domain";
import { useRow } from "@/hooks/use-data";
import { DOMAIN_META } from "@/lib/domains";
import { discardSession, elapsedMs, finishSession, pauseSession, resumeSession, useActiveSession, type ActiveSession } from "./store";

function useClock(running: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [running]);
  return now;
}

const clock = (ms: number) => {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(h ? 2 : 1, "0");
  return `${h ? `${h}:` : ""}${mm}:${String(s % 60).padStart(2, "0")}`;
};

export function SessionDock() {
  const session = useActiveSession();
  return session ? <Dock key={session.startedAt} session={session} /> : null;
}

function Dock({ session }: { session: ActiveSession }) {
  const running = session.runningSince !== null;
  const now = useClock(running);
  const [finishing, setFinishing] = useState(false);
  const ms = elapsedMs(session, Math.max(now, session.runningSince ?? 0));
  const target = session.targetMinutes * 60_000;
  const reached = ms >= target;

  return (
    <>
      <div
        role="region"
        aria-label="Learning session"
        className="fixed inset-x-3 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 overflow-hidden rounded-lg border bg-popover shadow-xl shadow-black/25 md:inset-x-auto md:bottom-5 md:left-1/2 md:w-[26rem] md:-translate-x-1/2"
      >
        <div className="flex items-center gap-3 px-3 py-2">
          <DomainBrick domain={session.domain} />
          <Link href={session.href} className="min-w-0 flex-1 hover:underline">
            <span className="block truncate text-[13px] font-medium">{session.title}</span>
            <span className="block text-xs text-muted-foreground">{running ? (reached ? "You've reached your time" : `of ${session.targetMinutes} min`) : "Paused"}</span>
          </Link>
          <span className="text-[15px] font-medium tabular-nums" role="timer">{clock(ms)}</span>
          <Button variant="ghost" size="icon-sm" onClick={running ? pauseSession : resumeSession} aria-label={running ? "Pause" : "Resume"}>
            {running ? <Pause /> : <Play />}
          </Button>
          <Button size="sm" onClick={() => { pauseSession(); setFinishing(true); }}>Finish</Button>
        </div>
        <div className="h-0.5 bg-muted">
          <div className="h-full transition-[width] duration-1000 ease-linear" style={{ width: `${Math.min(100, (ms / target) * 100)}%`, background: DOMAIN_META[session.domain].color }} />
        </div>
      </div>
      <Dialog open={finishing} onOpenChange={setFinishing}>
        {finishing && <FinishForm session={session} measured={Math.max(1, Math.round(ms / 60_000))} close={() => setFinishing(false)} />}
      </Dialog>
    </>
  );
}

function FinishForm({ session, measured, close }: { session: ActiveSession; measured: number; close: () => void }) {
  // A timer that ran all night shouldn't become ten hours of learning.
  const forgotten = measured > Math.max(180, session.targetMinutes * 3);
  const [minutes, setMinutes] = useState(String(forgotten ? session.targetMinutes : measured));
  const progress = useRow("lessonProgress", session.lessonId);
  const canComplete = !!session.lessonId && progress !== undefined && progress?.status !== "completed";
  const [complete, setComplete] = useState(true);
  const value = Math.round(Number(minutes));
  const valid = value >= 1 && value <= 1440;

  const save = async () => {
    if (!valid) return;
    await finishSession(value, canComplete && complete);
    toast.success(`${value} min added`, { description: canComplete && complete ? `Lesson completed. +${value + 20} XP` : `+${value} XP` });
    close();
  };

  return (
    <DialogContent className="max-w-sm">
      <DialogHeader>
        <DialogTitle>Finish this session</DialogTitle>
        <DialogDescription>{forgotten ? `The timer ran for ${measured} minutes. Correct the time if it was left on.` : session.title}</DialogDescription>
      </DialogHeader>
      <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <div className="grid gap-1.5">
          <Label htmlFor="session-minutes">Minutes</Label>
          <Input id="session-minutes" type="number" inputMode="numeric" min={1} max={1440} value={minutes} onChange={(e) => setMinutes(e.target.value)} className="w-28" />
        </div>
        {canComplete && (
          <label className="flex items-center gap-2.5 text-sm">
            <input type="checkbox" checked={complete} onChange={(e) => setComplete(e.target.checked)} className="size-4 accent-(--ring)" />
            Mark the lesson as completed
          </label>
        )}
        <DialogFooter className="sm:justify-between">
          <Button variant="ghost" onClick={() => { discardSession(); close(); }}>Discard</Button>
          <Button type="submit" disabled={!valid}><Check />Save session</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
