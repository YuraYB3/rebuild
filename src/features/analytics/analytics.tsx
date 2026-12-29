"use client";
import { useMemo, useState } from "react";
import { Check } from "lucide-react";
import { DomainBrick } from "@/components/domain";
import { Empty, Page, PageHeader, SectionTitle, Skeleton } from "@/components/page";
import { Progress } from "@/components/ui/progress";
import { Segmented } from "@/components/ui/segmented";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useActivity, useRows, useToday } from "@/hooks/use-data";
import { useParam } from "@/hooks/use-param";
import { categoriesIn, LESSONS, lessonsIn } from "@/lib/content";
import { addDays, formatDay, startOfWeek, toDay, type Day } from "@/lib/dates";
import { DOMAIN_META, DOMAINS } from "@/lib/domains";
import { achievements, activeDays, cumulative, level, minutesByDomain, REST_DAYS, rhythm, timeSeries, xp, type Activity, type Grain } from "@/lib/stats";
import { cn, formatMinutes, plural } from "@/lib/utils";
import { GrowthChart, Heatmap, TimeChart } from "./charts";
import { tr } from "@/lib/i18n";

export function AnalyticsPage() {
  const [tab, setTab] = useParam("tab");
  const activity = useActivity();
  const today = useToday();
  return (
    <Page>
      <PageHeader title={tr("Analytics")} description={tr("What you have built so far. A quiet week is information, not a verdict.")} />
      <Tabs value={tab ?? "overview"} onValueChange={(t) => setTab(t)}>
        <TabsList>
          <TabsTrigger value="overview">{tr("Overview")}</TabsTrigger>
          <TabsTrigger value="achievements">{tr("Achievements")}</TabsTrigger>
          <TabsTrigger value="reflections">{tr("Reflections")}</TabsTrigger>
        </TabsList>
        {!activity || !today ? <Skeleton className="mt-6 h-96" /> : (
          <>
            <TabsContent value="overview"><Overview a={activity} today={today} /></TabsContent>
            <TabsContent value="achievements"><Achievements a={activity} /></TabsContent>
            <TabsContent value="reflections"><Reflections a={activity} /></TabsContent>
          </>
        )}
      </Tabs>
    </Page>
  );
}

function Overview({ a, today }: { a: Activity; today: Day }) {
  const [grain, setGrain] = useState<Grain>("day");
  const series = useMemo(() => timeSeries(a.sessions, grain, today), [a.sessions, grain, today]);
  const growth = useMemo(() => cumulative(a, today), [a, today]);
  const days = activeDays(a);
  const by = minutesByDomain(a.sessions);
  const sum = DOMAINS.reduce((n, d) => n + by[d], 0);
  const max = Math.max(1, ...Object.values(by));
  const ranked = [...DOMAINS].sort((x, y) => by[y] - by[x]);
  const done = new Set(a.progress.filter((p) => p.status === "completed").map((p) => p.id));
  const touched = new Set(a.progress.filter((p) => p.status !== "untouched").map((p) => p.id));
  const topics = new Set(LESSONS.filter((l) => touched.has(l.id)).map((l) => `${l.domain}/${l.category}`)).size;
  const month = days.filter((d) => d > addDays(today, -28)).length;
  const week = Object.values(minutesByDomain(a.sessions, startOfWeek(today), today)).reduce((x, y) => x + y, 0);

  return (
    <div className="space-y-14">
      <div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-3 lg:grid-cols-6">
          {[
            [tr("All learning time"), formatMinutes(sum)],
            [tr("This week"), formatMinutes(week)],
            [tr("Lessons completed"), String(done.size)],
            [tr("Words started"), String(a.vocab.filter((v) => v.firstReviewedAt).length)],
            [tr("Topics explored"), String(topics)],
            [tr("Active days, last 4 weeks"), String(month)],
          ].map(([k, v]) => <div key={k} className="flex flex-col justify-between"><dt className="text-[13px] text-muted-foreground">{k}</dt><dd className="mt-1 text-xl font-semibold">{v}</dd></div>)}
        </dl>
        <p className="mt-5 text-[13px] text-muted-foreground">
          {days.length ? tr("Current rhythm: {0}. Up to {1} rest days in a row never break it.", plural(rhythm(days, today), "learning day"), REST_DAYS) : tr("These numbers are real, so they start at zero. Finish a session or a lesson, and the charts begin.")}
        </p>
      </div>
      <section>
        <SectionTitle className="flex-wrap" action={<Segmented<Grain> label={tr("Group by")} value={grain} onChange={setGrain} options={[{ value: "day", label: tr("Days") }, { value: "week", label: tr("Weeks") }, { value: "month", label: tr("Months") }]} />}>{tr("Learning time")}</SectionTitle>
        <TimeChart data={series} grain={grain} />
      </section>
      <section><SectionTitle>{tr("Consistency")}</SectionTitle><Heatmap sessions={a.sessions} today={today} /></section>
      <div className="grid gap-x-12 gap-y-14 lg:grid-cols-2">
        <section>
          <SectionTitle>{tr("Where the time goes")}</SectionTitle>
          <ul className="space-y-4">
            {ranked.map((d) => (
              <li key={d}>
                <div className="mb-1.5 flex justify-between text-sm"><span>{DOMAIN_META[d].label}</span><span className="text-muted-foreground">{formatMinutes(by[d])}{sum > 0 && ` · ${Math.round((by[d] / sum) * 100)}%`}</span></div>
                <div className="h-3"><div className="h-full rounded-r-[4px]" style={{ width: `${(by[d] / max) * 100}%`, background: DOMAIN_META[d].color }} /></div>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <SectionTitle>{tr("Progress over time")}</SectionTitle>
          <div className="grid gap-8 sm:grid-cols-2"><GrowthChart data={growth} field="lessons" label={tr("Lessons completed")} /><GrowthChart data={growth} field="words" label={tr("Words started")} /></div>
        </section>
      </div>
      <section>
        <SectionTitle>{tr("Progress by category")}</SectionTitle>
        <div className="grid gap-x-12 gap-y-8 md:grid-cols-2">
          {DOMAINS.map((d) => (
            <div key={d}>
              <h3 className="mb-2 flex items-center gap-2 text-sm font-medium"><DomainBrick domain={d} />{DOMAIN_META[d].label}</h3>
              <ul>
                {categoriesIn(d).map((c) => {
                  const list = lessonsIn(d).filter((l) => l.category === c);
                  const n = list.filter((l) => done.has(l.id)).length;
                  return <li key={c} className="grid grid-cols-[minmax(0,1fr)_6rem_3rem] items-center gap-3 py-1 text-[13px]"><span className="truncate text-muted-foreground">{c}</span><Progress label={tr("{0}: {1} of {2}", c, n, list.length)} value={(n / list.length) * 100} color={DOMAIN_META[d].color} /><span className="text-right tabular-nums">{n}/{list.length}</span></li>;
                })}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function Achievements({ a }: { a: Activity }) {
  const unlocked = new Map(useRows("achievements")?.map((u) => [u.id, u.unlockedAt]));
  const list = achievements(a);
  const points = xp(a);
  const lv = level(points);
  return (
    <div>
      <div className="mb-10 max-w-md">
        <p className="text-2xl font-semibold">{tr("Level {0}", lv.level)}</p>
        <p className="mb-3 mt-1 text-sm text-muted-foreground">{tr("{0} XP. {1} more to level {2}.", points, lv.next - points, lv.level + 1)}</p>
        <Progress label={tr("Progress to the next level")} value={lv.progress * 100} />
        <p className="mt-3 text-[13px] text-muted-foreground">{tr("A minute of learning is 1 XP, a new lesson 20, a review 2, a reflection 5. XP never goes down.")}</p>
      </div>
      {(["Milestones", "Explorer", "Consistency"] as const).map((g) => (
        <section key={g} className="mb-10">
          <SectionTitle>{g === "Explorer" ? tr("Explorer badges") : tr(g)}</SectionTitle>
          <ul className="grid gap-x-10 sm:grid-cols-2">
            {list.filter((x) => x.group === g).map((x) => {
              const at = unlocked.get(x.id);
              const got = !!at || x.value >= x.target;
              const fmt = (n: number) => (x.unit ? formatMinutes(n) : String(n));
              return (
                <li key={x.id} className="flex gap-3.5 border-t py-3.5">
                  <span className={cn("mt-0.5 flex h-5 w-8 shrink-0 items-center justify-center rounded-[3px]", got ? "bg-foreground text-background" : "border border-dashed border-input")}>{got && <Check className="size-3.5" strokeWidth={3} />}</span>
                  <div className="min-w-0 flex-1">
                    <p className={cn("font-medium", !got && "text-muted-foreground")}>{x.title}</p>
                    <p className="text-[13px] text-muted-foreground">{x.description}</p>
                    {!got && <Progress className="mt-2.5" label={tr("{0}: {1} of {2}", x.title, fmt(x.value), fmt(x.target))} value={(x.value / x.target) * 100} />}
                  </div>
                  <span className="shrink-0 text-[13px] text-muted-foreground">{got ? at && formatDay(toDay(new Date(at))) : `${fmt(Math.min(x.value, x.target))} / ${fmt(x.target)}`}</span>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

const feeling = (n: number) => [tr("Rough"), tr("Low"), tr("Okay"), tr("Good"), tr("Great")][n - 1];
function Reflections({ a }: { a: Activity }) {
  const rows = [...a.reflections].sort((x, y) => y.day.localeCompare(x.day));
  if (!rows.length) return <Empty title={tr("No reflections yet")}>{tr("Your answers from the dashboard are collected here, day by day.")}</Empty>;
  return (
    <ul className="max-w-3xl divide-y">
      {rows.map((r) => (
        <li key={r.id} className="grid gap-x-8 gap-y-3 py-6 sm:grid-cols-[9rem_minmax(0,1fr)]">
          <div><p className="font-medium">{formatDay(r.day, { day: "numeric", month: "long" })}</p>{r.feeling && <p className="text-[13px] text-muted-foreground">{tr("Felt {0}", feeling(r.feeling).toLowerCase())}</p>}</div>
          <dl className="space-y-3">
            {([[tr("Learned"), r.learned], [tr("Interesting"), r.interesting], [tr("Explore next"), r.next]] as const).filter(([, v]) => v.trim()).map(([k, v]) => <div key={k}><dt className="text-[13px] text-muted-foreground">{k}</dt><dd className="whitespace-pre-wrap font-reading">{v}</dd></div>)}
          </dl>
        </li>
      ))}
    </ul>
  );
}
