"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { tr } from "@/lib/i18n";
import { logRound } from "@/lib/practice";

/** The end of a round. Adds the time once, when it appears. */
export function GameEnd({ title, name, started, again, children }: { title: string; /** English name of the session. */ name: string; started: number; again: () => void; children?: React.ReactNode }) {
  const [minutes, setMinutes] = useState(0);
  useEffect(() => {
    let live = true;
    // Deferred, so that the double run of effects in development doesn't count the round twice.
    const t = setTimeout(() => void logRound(name, "english", started).then((m) => live && setMinutes(m)));
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [name, started]);
  return (
    <div className="max-w-2xl" aria-live="polite">
      <h3 className="text-xl font-semibold">{title}</h3>
      {minutes > 0 && <p className="mt-1 text-muted-foreground">{tr("{0} min added to your learning time.", minutes)}</p>}
      {children}
      <Button className="mt-6" onClick={again}>{tr("Play again")}</Button>
    </div>
  );
}
