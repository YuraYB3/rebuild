"use client";
import { useState } from "react";
import { Check, Plus } from "lucide-react";
import { DomainBrick } from "@/components/domain";
import { Page, PageHeader, SectionTitle } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectField } from "@/components/ui/select";
import { useRows, useToday } from "@/hooks/use-data";
import { addDays, formatDay, type Day } from "@/lib/dates";
import { newId } from "@/lib/db/repo";
import type { EnergyMode, PlanItem } from "@/lib/db/types";
import { DOMAIN_META, DOMAINS, type Domain } from "@/lib/domains";
import { MODES } from "@/lib/planner";
import { cn, formatMinutes } from "@/lib/utils";
import { PlanList } from "./plan-list";
import { usePlan } from "./use-plan";

export function PlannerPage() {
  const today = useToday();
  const state = usePlan(today);
  const items = state.plan?.items.filter((i) => i.status !== "postponed") ?? [];
  return (
    <Page>
      <PageHeader title="Planner" description="Choose how much energy you have. The plan adapts to you, and you can change any part of it." />
      <div role="radiogroup" aria-label="Energy today" className="mb-10 grid gap-3 sm:grid-cols-3">
        {(Object.keys(MODES) as EnergyMode[]).map((m) => {
          const on = state.plan?.mode === m;
          return (
            <button key={m} role="radio" disabled={!state.ready} aria-checked={on} onClick={() => void state.actions?.setMode(m)} className={cn("rounded-lg border p-4 text-left transition-colors hover:bg-accent", on && "border-foreground/60 bg-card")}>
              <span className="flex items-center justify-between font-medium">{MODES[m].label}{on && <Check className="size-4" />}</span>
              <span className="mt-1 block text-sm text-muted-foreground">{MODES[m].description}</span>
            </button>
          );
        })}
      </div>
      <div className="grid gap-x-10 gap-y-12 lg:grid-cols-[minmax(0,1fr)_280px]">
        <section>
          <SectionTitle action={items.length > 0 && <span className="text-[13px] text-muted-foreground">{formatMinutes(items.reduce((n, i) => n + i.minutes, 0))} in total</span>}>{today ? formatDay(today, { weekday: "long", day: "numeric", month: "long" }) : "Today"}</SectionTitle>
          <PlanList state={state} />
          <AddActivity add={(i) => state.actions?.add(i)} />
        </section>
        {today && <Recent today={today} />}
      </div>
    </Page>
  );
}

function AddActivity({ add }: { add: (i: PlanItem) => void }) {
  const [title, setTitle] = useState("");
  const [domain, setDomain] = useState<Domain>("discover");
  const [minutes, setMinutes] = useState("20");
  return (
    <form
      className="mt-8 flex flex-wrap items-end gap-2 border-t pt-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!title.trim()) return;
        add({ id: `own:${newId()}`, kind: "reading", domain, title: title.trim(), lessonId: null, href: DOMAIN_META[domain].href, minutes: Number(minutes), status: "planned" });
        setTitle("");
      }}
    >
      <div className="grid flex-1 basis-56 gap-1.5"><Label htmlFor="own-title">Add something of your own</Label><Input id="own-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Read 20 pages, watch a talk…" /></div>
      <SelectField label="Area" value={domain} onChange={setDomain} options={DOMAINS.map((d) => ({ value: d, label: DOMAIN_META[d].short }))} />
      <SelectField label="Duration" value={minutes} onChange={setMinutes} options={["5", "10", "15", "20", "30", "45", "60", "90"].map((m) => ({ value: m, label: `${m} min` }))} />
      <Button type="submit" variant="secondary" disabled={!title.trim()}><Plus />Add</Button>
    </form>
  );
}

function Recent({ today }: { today: Day }) {
  const sessions = useRows("sessions")?.filter((s) => s.day < today && s.day >= addDays(today, -10)).sort((a, b) => b.startedAt.localeCompare(a.startedAt)) ?? [];
  const days = [...new Set(sessions.map((s) => s.day))];
  return (
    <section>
      <SectionTitle>Recently</SectionTitle>
      {!days.length && <p className="text-sm text-muted-foreground">Finished sessions from past days appear here. Days off don&apos;t.</p>}
      <ul className="space-y-5">
        {days.map((d) => (
          <li key={d}>
            <p className="mb-1 text-[13px] text-muted-foreground">{formatDay(d, { weekday: "long", day: "numeric", month: "short" })}</p>
            <ul>{sessions.filter((s) => s.day === d).map((s) => <li key={s.id} className="flex items-center gap-2 py-0.5 text-sm"><DomainBrick domain={s.domain} /><span className="min-w-0 flex-1 truncate">{s.title}</span><span className="text-[13px] text-muted-foreground">{s.minutes} min</span></li>)}</ul>
          </li>
        ))}
      </ul>
    </section>
  );
}
