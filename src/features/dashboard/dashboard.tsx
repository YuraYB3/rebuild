"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { DomainBrick } from "@/components/domain";
import { Page, Panel, SectionTitle, Skeleton } from "@/components/page";
import { SPARKS } from "@/data/sparks";
import { THOUGHTS } from "@/data/thoughts";
import { ModePicker, PlanList } from "@/features/planner/plan-list";
import { usePlan } from "@/features/planner/use-plan";
import { SparkCard } from "@/features/learn/spark-card";
import { useActivity, useProfile, useToday } from "@/hooks/use-data";
import { getLesson, lessonHref, LESSONS } from "@/lib/content";
import { diffDays, formatDay, startOfWeek, type Day } from "@/lib/dates";
import { patch } from "@/lib/db/repo";
import { DOMAIN_META } from "@/lib/domains";
import { isDue } from "@/lib/srs";
import { activeDays, level, minutesByDomain, rhythm, xp } from "@/lib/stats";
import { formatMinutes, plural } from "@/lib/utils";
import { ReflectionForm } from "./reflection";
import { Wall } from "./wall";

const pick = <T,>(list: readonly T[], day: Day) => list[Math.abs(diffDays(day, "2026-01-01")) % list.length];

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? "Good night" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export function Dashboard() {
  const today = useToday();
  const profile = useProfile();
  const activity = useActivity();
  const plan = usePlan(today);

  const stats = useMemo(() => {
    if (!activity || !today) return null;
    const week = Object.values(minutesByDomain(activity.sessions, startOfWeek(today), today)).reduce((a, b) => a + b, 0);
    const completed = activity.progress.filter((p) => p.status === "completed");
    return {
      total: activity.sessions.reduce((n, s) => n + s.minutes, 0),
      completed: completed.filter((p) => p.track === "learn").length,
      known: completed.length,
      rhythm: rhythm(activeDays(activity), today),
      week,
      areas: new Set(activity.progress.filter((p) => p.status !== "untouched").map((p) => getLesson(p.id)).filter((l) => l !== undefined).map((l) => `${l.domain}/${l.category}`)).size,
      allAreas: new Set(LESSONS.map((l) => `${l.domain}/${l.category}`)).size,
      due: activity.progress.filter((p) => isDue(p.dueAt)).length + activity.vocab.filter((v) => isDue(v.dueAt)).length,
      level: level(xp(activity)),
      xp: xp(activity),
      recent: activity.progress.filter((p) => p.openedAt && p.status === "in_progress").sort((a, b) => b.openedAt!.localeCompare(a.openedAt!)).slice(0, 4),
    };
  }, [activity, today]);

  if (!today || !profile.loaded || !stats || !activity)
    return (
      <Page>
        <Skeleton className="h-9 w-72" />
        <Skeleton className="mt-3 h-5 w-96 max-w-full" />
        <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]"><Skeleton className="h-80" /><Skeleton className="h-80" /></div>
      </Page>
    );

  const goal = profile.weeklyGoalMinutes;
  const days = profile.recoveryStart ? diffDays(today, profile.recoveryStart) + 1 : null;
  const span = profile.recoveryStart && profile.recoveryTarget ? diffDays(profile.recoveryTarget, profile.recoveryStart) : 0;
  const nextUp = LESSONS.filter((l) => !activity.progress.some((p) => p.id === l.id && p.status !== "untouched") && l.order === 1);

  return (
    <Page>
      <header className="mb-9 flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <div>
          <p className="text-sm text-muted-foreground">
            {formatDay(today, { weekday: "long", day: "numeric", month: "long" })}
            {days !== null && days > 0 && ` · day ${days} of recovery`}
          </p>
          <h1 className="mt-1 text-[28px] font-semibold leading-tight md:text-[32px]">{greeting()}{profile.name && `, ${profile.name}`}</h1>
          <p className="mt-2 font-reading text-[17px] text-muted-foreground">{pick(THOUGHTS, today)}</p>
        </div>
        <div className="w-full space-y-3 sm:w-64">
          {span > 0 && days !== null && (
            <div>
              <div className="mb-1.5 flex justify-between text-[13px]"><span className="text-muted-foreground">Recovery, by your dates</span><span>{Math.min(100, Math.max(0, Math.round((days / span) * 100)))}%</span></div>
              <Progress label="Recovery" value={(days / span) * 100} />
            </div>
          )}
          <div>
            <div className="mb-1.5 flex justify-between text-[13px]"><span className="text-muted-foreground">Library explored</span><span>{stats.known} of {LESSONS.length}</span></div>
            <Progress label="Library explored" value={(stats.known / LESSONS.length) * 100} />
          </div>
        </div>
      </header>

      {!profile.name && <Welcome />}

      <div className="grid gap-x-8 gap-y-10 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section>
          <SectionTitle className="flex-wrap" action={<ModePicker state={plan} />}>Today&apos;s focus</SectionTitle>
          <PlanList state={plan} />
        </section>

        <Panel className="self-start">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="text-[15px] font-semibold">Your wall</h2>
            <Link href="/analytics?tab=achievements" className="text-[13px] text-muted-foreground hover:text-foreground">Level {stats.level.level}</Link>
          </div>
          <Wall sessions={activity.sessions} />
          <p className="mt-3 text-[13px] text-muted-foreground">{activity.sessions.length ? "One brick for every ten minutes. It only ever grows." : "Every ten minutes of learning lays one brick. Days off leave no gap."}</p>
          <div className="mt-4 border-t pt-4">
            <div className="mb-1.5 flex justify-between text-[13px]"><span className="text-muted-foreground">To level {stats.level.level + 1}</span><span className="tabular-nums">{stats.xp - stats.level.start} / {stats.level.next - stats.level.start} XP</span></div>
            <Progress label={`Progress to level ${stats.level.level + 1}`} value={stats.level.progress * 100} />
          </div>
        </Panel>
      </div>

      <dl className="my-10 grid grid-cols-2 gap-y-6 border-y py-5 sm:grid-cols-5">
        {[
          ["Learning time", formatMinutes(stats.total)],
          ["Lessons completed", String(stats.completed)],
          ["Current rhythm", stats.rhythm ? plural(stats.rhythm, "day") : "Any time"],
          ["This week", goal ? `${Math.round((stats.week / goal) * 100)}% of ${formatMinutes(goal)}` : formatMinutes(stats.week)],
          ["Areas explored", `${stats.areas} of ${stats.allAreas}`],
        ].map(([label, value]) => (
          <div key={label} className="pr-3 sm:border-l sm:pl-5 sm:first:border-l-0 sm:first:pl-0">
            <dt className="text-[13px] text-muted-foreground">{label}</dt>
            <dd className="mt-0.5 text-[17px] font-semibold">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-x-8 gap-y-10 lg:grid-cols-2">
        <div className="space-y-10">
          <section>
            <SectionTitle action={stats.due > 0 && <Button asChild variant="ghost" size="sm"><Link href="/review"><RotateCcw />{stats.due} to review</Link></Button>}>
              {stats.recent.length ? "Continue learning" : "Good places to start"}
            </SectionTitle>
            <ul className="divide-y">
              {(stats.recent.length ? stats.recent.map((p) => getLesson(p.id)) : nextUp).map((l) => l && (
                <li key={l.id}>
                  <Link href={lessonHref(l.id)} className="group flex items-center gap-3 py-3">
                    <DomainBrick domain={l.domain} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium group-hover:underline">{l.title}</span>
                      <span className="block truncate text-[13px] text-muted-foreground">{DOMAIN_META[l.domain].short} · {l.category} · {l.minutes} min</span>
                    </span>
                    <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          <SparkCard key={today} spark={pick(SPARKS, today)} />
        </div>
        <section>
          <SectionTitle action={<Button asChild variant="ghost" size="sm"><Link href="/analytics?tab=reflections">Past days</Link></Button>}>Reflection</SectionTitle>
          <ReflectionForm key={today} day={today} />
        </section>
      </div>
    </Page>
  );
}

function Welcome() {
  const [name, setName] = useState("");
  const [start, setStart] = useState("");
  return (
    <Panel className="mb-9">
      <form
        className="flex flex-wrap items-end gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) void patch("profile", "me", { name: name.trim(), recoveryStart: start || null });
        }}
      >
        <div className="grid flex-1 basis-48 gap-1.5"><Label htmlFor="w-name">What should I call you?</Label><Input id="w-name" autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div className="grid flex-1 basis-48 gap-1.5"><Label htmlFor="w-start">When did your recovery begin? <span className="font-normal text-muted-foreground">Optional</span></Label><Input id="w-start" type="date" value={start} onChange={(e) => setStart(e.target.value)} /></div>
        <Button type="submit" disabled={!name.trim()}>Save</Button>
        <p className="w-full text-[13px] text-muted-foreground">Used an account before? <Link href="/auth" className="text-foreground underline decoration-input underline-offset-4">Sign in</Link> to bring your data to this device.</p>
      </form>
    </Panel>
  );
}
