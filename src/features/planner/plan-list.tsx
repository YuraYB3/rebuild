"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, Ellipsis, Minus, MoonStar, Play, Plus, Replace, Shuffle, Trash2, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Segmented } from "@/components/ui/segmented";
import { DomainBrick } from "@/components/domain";
import { Skeleton } from "@/components/page";
import { startSession, useActiveSession } from "@/features/session/store";
import type { EnergyMode, PlanItem } from "@/lib/db/types";
import { DOMAIN_META } from "@/lib/domains";
import { MODES } from "@/lib/planner";
import { cn, formatMinutes } from "@/lib/utils";
import type { usePlan } from "./use-plan";

type PlanState = ReturnType<typeof usePlan>;

export function ModePicker({ state, className }: { state: PlanState; className?: string }) {
  return (
    <Segmented<EnergyMode>
      disabled={!state.ready}
      label="How much energy do you have today?"
      value={state.plan?.mode ?? "normal"}
      onChange={(m) => void state.actions?.setMode(m)}
      options={(Object.keys(MODES) as EnergyMode[]).map((m) => ({ value: m, label: MODES[m].label }))}
      className={className}
    />
  );
}

export function PlanList({ state }: { state: PlanState }) {
  const { plan, actions, optionsFor } = state;
  const router = useRouter();
  const session = useActiveSession();
  const [replacing, setReplacing] = useState<PlanItem | null>(null);
  if (!plan || !actions) return <div className="space-y-2">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-15" />)}</div>;

  const active = plan.items.filter((i) => i.status !== "postponed");
  const postponed = plan.items.filter((i) => i.status === "postponed");
  const left = active.filter((i) => i.status === "planned");
  const { step, range } = MODES[plan.mode];

  const start = (i: PlanItem) => {
    if (session && session.planItemId !== i.id) {
      toast("Another session is running", { description: "Finish or discard it first." });
      return;
    }
    if (!session) startSession({ title: i.title, domain: i.domain, lessonId: i.lessonId, href: i.href, planItemId: i.id, targetMinutes: i.minutes });
    router.push(i.href);
  };
  const replaceWith = (next: PlanItem) => {
    if (replacing) void actions.replace(replacing.id, next);
    setReplacing(null);
  };

  return (
    <div>
      <ul className="divide-y rounded-lg border bg-card">
        {active.map((i) => {
          const done = i.status === "done";
          const running = session?.planItemId === i.id;
          return (
            <li key={i.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-3 sm:flex-nowrap sm:px-4">
              <button
                aria-label={done ? `Mark “${i.title}” as not done` : `Mark “${i.title}” as done`}
                aria-pressed={done}
                onClick={() => void (done ? actions.undoComplete(i) : actions.complete(i))}
                className={cn("flex size-5 shrink-0 items-center justify-center rounded-[4px] border border-input transition-colors hover:border-foreground", done && "border-transparent text-white")}
                style={done ? { background: DOMAIN_META[i.domain].color } : undefined}
              >
                {done && <Check className="size-3.5" strokeWidth={3} />}
              </button>
              <div className="min-w-0 flex-1 basis-3/5">
                <Link href={i.href} className={cn("block truncate font-medium hover:underline", done && "text-muted-foreground")}>{i.title}</Link>
                <span className="mt-0.5 flex items-center gap-2 text-[13px] text-muted-foreground">
                  <DomainBrick domain={i.domain} />{DOMAIN_META[i.domain].short}{i.carried && <span>· from yesterday</span>}
                </span>
              </div>
              <div className="ml-8 flex flex-1 items-center justify-end gap-1 sm:ml-0 sm:flex-none">
                {done ? (
                  <span className="pr-2 text-[13px] text-muted-foreground">{i.minutes} min</span>
                ) : (
                  <div className="mr-auto flex items-center sm:mr-2" role="group" aria-label={`Duration of ${i.title}`}>
                    <Button variant="ghost" size="icon-sm" aria-label="Shorter" disabled={i.minutes <= 5} onClick={() => void actions.setMinutes(i.id, Math.max(5, i.minutes - (i.minutes <= range[0] ? 5 : step)))}><Minus /></Button>
                    <span className="w-14 text-center text-[13px] tabular-nums">{i.minutes} min</span>
                    <Button variant="ghost" size="icon-sm" aria-label="Longer" disabled={i.minutes >= 120} onClick={() => void actions.setMinutes(i.id, Math.min(120, i.minutes + step))}><Plus /></Button>
                  </div>
                )}
                {!done && <Button size="sm" variant={running ? "outline" : "secondary"} onClick={() => start(i)}><Play />{running ? "Open" : "Start"}</Button>}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={`More for ${i.title}`}><Ellipsis /></Button></DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {done ? (
                      <DropdownMenuItem onSelect={() => void actions.undoComplete(i)}><Undo2 />Not done yet</DropdownMenuItem>
                    ) : (
                      <>
                        <DropdownMenuItem onSelect={() => void actions.complete(i)}><Check />Mark as done</DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => setReplacing(i)}><Replace />Replace</DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => void actions.postpone(i.id)}><MoonStar />Move to tomorrow</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onSelect={() => void actions.remove(i.id)}><Trash2 />Remove from today</DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </li>
          );
        })}
        {active.length === 0 && <li className="px-4 py-8 text-center text-sm text-muted-foreground">Nothing planned. That&apos;s a fine plan, too.</li>}
      </ul>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[13px] text-muted-foreground">
        <span>
          {left.length ? `${formatMinutes(left.reduce((n, i) => n + i.minutes, 0))} left, if it suits you` : active.length ? "All done for today. Enjoy the rest of it." : ""}
          {postponed.length > 0 && ` · ${postponed.length} moved to tomorrow `}
          {postponed.length > 0 && <button className="underline underline-offset-4 hover:text-foreground" onClick={() => postponed.forEach((i) => void actions.restore(i.id))}>Bring back</button>}
        </span>
        <Button variant="ghost" size="sm" onClick={() => void actions.setMode(plan.mode, true)}><Shuffle />Suggest something else</Button>
      </div>

      <Dialog open={!!replacing} onOpenChange={(o) => !o && setReplacing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Replace with something else</DialogTitle>
            <DialogDescription>Instead of “{replacing?.title}”</DialogDescription>
          </DialogHeader>
          <div className="-mx-2 max-h-[55dvh] overflow-y-auto">
            {replacing && optionsFor(replacing).map((o) => (
              <button key={o.id} onClick={() => replaceWith(o)} className="flex w-full items-center gap-3 rounded-md px-2 py-2.5 text-left text-sm hover:bg-accent">
                <DomainBrick domain={o.domain} />
                <span className="flex-1">{o.title}</span>
                <span className="text-[13px] text-muted-foreground">{DOMAIN_META[o.domain].short}</span>
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
