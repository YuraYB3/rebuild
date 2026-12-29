"use client";
import { useMemo, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DomainBrick, DomainTag } from "@/components/domain";
import { addDays, formatDay, startOfWeek, type Day } from "@/lib/dates";
import type { Session } from "@/lib/db/types";
import { DOMAIN_META, DOMAINS, type Domain } from "@/lib/domains";
import type { Grain, timeSeries } from "@/lib/stats";
import { formatMinutes } from "@/lib/utils";
import { tr } from "@/lib/i18n";

type TimeRow = ReturnType<typeof timeSeries>[number];
const total = (r: TimeRow) => DOMAINS.reduce((n, d) => n + r[d], 0);
const axis = { tick: { fill: "var(--muted-foreground)", fontSize: 12 }, tickLine: false, axisLine: false } as const;
const short = (day: Day, grain: Grain) => formatDay(day, grain === "month" ? { month: "short" } : { day: "numeric", month: "short" });
const long = (day: Day, grain: Grain) =>
  grain === "month" ? formatDay(day, { month: "long", year: "numeric" }) : grain === "week" ? tr("{0} to {1}", formatDay(day), formatDay(addDays(day, 6))) : formatDay(day, { weekday: "long", day: "numeric", month: "long" });

/** Hour marks once there is more than an hour to show, so the axis never reads "83 min". */
function minuteTicks(max: number) {
  const step = [5, 10, 15, 30, 60, 120, 180, 300, 600, 1200].find((s) => max / s <= 4) ?? 2400;
  return Array.from({ length: Math.max(1, Math.ceil(max / step)) + 1 }, (_, i) => i * step);
}

function Segment({ x = 0, y = 0, width = 0, height = 0, fill, payload, domain }: { x?: number; y?: number; width?: number; height?: number; fill?: string; payload?: TimeRow; domain: Domain }) {
  if (!payload || height <= 0) return null;
  const top = [...DOMAINS].reverse().find((d) => payload[d] > 0);
  if (domain !== top) return <rect x={x} y={y + 2} width={width} height={Math.max(0, height - 2)} fill={fill} />;
  const r = Math.min(4, height, width / 2);
  return <path d={`M${x},${y + height}V${y + r}Q${x},${y} ${x + r},${y}H${x + width - r}Q${x + width},${y} ${x + width},${y + r}V${y + height}Z`} fill={fill} />;
}

const tipClass = "rounded-lg border bg-popover px-3 py-2 text-[13px] shadow-xl shadow-black/20";

export function TimeChart({ data, grain }: { data: TimeRow[]; grain: Grain }) {
  const ticks = minuteTicks(Math.max(...data.map(total), 15));
  return (
    <div>
      <div className="h-64" role="img" aria-label={tr("Learning time per period, split by area. The same numbers are in the table below.")}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 0, bottom: 0, left: 0 }} accessibilityLayer>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="period" tickFormatter={(d: Day) => short(d, grain)} minTickGap={18} {...axis} />
            <YAxis width={52} ticks={ticks} domain={[0, ticks[ticks.length - 1]]} tickFormatter={(m: number) => (m === 0 ? "0" : ticks[ticks.length - 1] > 60 && m % 30 === 0 ? tr("{0} h", m / 60) : tr("{0} min", m))} {...axis} />
            <Tooltip
              cursor={{ fill: "var(--accent)" }}
              isAnimationActive={false}
              content={({ active, payload }) => {
                const row = payload?.[0]?.payload as TimeRow | undefined;
                if (!active || !row) return null;
                return (
                  <div className={tipClass}>
                    <p className="font-medium">{long(row.period, grain)}</p>
                    <p className="text-muted-foreground">{formatMinutes(total(row))}</p>
                    {DOMAINS.filter((d) => row[d]).map((d) => <p key={d} className="mt-1 flex items-center gap-2"><DomainBrick domain={d} />{DOMAIN_META[d].short}<span className="ml-auto pl-4 tabular-nums">{formatMinutes(row[d])}</span></p>)}
                  </div>
                );
              }}
            />
            {DOMAINS.map((d) => <Bar key={d} dataKey={d} stackId="time" maxBarSize={24} fill={DOMAIN_META[d].color} isAnimationActive={false} shape={(p: object) => <Segment {...p} domain={d} />} />)}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1">{DOMAINS.map((d) => <DomainTag key={d} domain={d} />)}</div>
      <DataTable head={[tr("Period"), ...DOMAINS.map((d) => DOMAIN_META[d].short), tr("Total")]} rows={data.map((r) => [long(r.period, grain), ...DOMAINS.map((d) => formatMinutes(r[d])), formatMinutes(total(r))])} />
    </div>
  );
}

export function DataTable({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <details className="mt-3 text-[13px]">
      <summary className="w-fit cursor-pointer text-muted-foreground hover:text-foreground">{tr("Show as a table")}</summary>
      <div className="mt-2 max-h-72 overflow-auto rounded-md border">
        <table className="w-full tabular-nums">
          <thead className="sticky top-0 bg-card"><tr>{head.map((h, i) => <th key={h} className={`px-3 py-2 font-medium ${i ? "text-right" : "text-left"}`}>{h}</th>)}</tr></thead>
          <tbody>{rows.map((r) => <tr key={r[0]} className="border-t">{r.map((c, i) => <td key={i} className={`whitespace-nowrap px-3 py-1.5 ${i ? "text-right" : ""}`}>{c}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </details>
  );
}

export function GrowthChart({ data, field, label }: { data: { period: Day; lessons: number; words: number }[]; field: "lessons" | "words"; label: string }) {
  const color = field === "words" ? "var(--english)" : "var(--foreground)";
  return (
    <figure>
      <figcaption className="mb-2"><span className="text-[13px] text-muted-foreground">{label}</span><span className="block text-2xl font-semibold">{data[data.length - 1][field]}</span></figcaption>
      <div className="h-36" role="img" aria-label={tr("{0}, last 12 weeks. Now {1}.", label, data[data.length - 1][field])}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 6, right: 6, bottom: 0, left: 0 }} accessibilityLayer>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="period" tickFormatter={(d: Day) => short(d, "week")} minTickGap={40} {...axis} />
            <YAxis width={30} allowDecimals={false} tickCount={4} domain={[0, (max: number) => Math.max(4, max)]} {...axis} />
            <Tooltip cursor={{ stroke: "var(--input)" }} isAnimationActive={false} content={({ active, payload }) => {
              const row = payload?.[0]?.payload as (typeof data)[number] | undefined;
              return active && row ? <div className={tipClass}><p className="font-medium">{row[field]}</p><p className="text-muted-foreground">{tr("by {0}", formatDay(row.period))}</p></div> : null;
            }} />
            <Area type="monotone" dataKey={field} stroke={color} strokeWidth={2} fill={color} fillOpacity={0.1} dot={false} activeDot={{ r: 4, stroke: "var(--card)", strokeWidth: 2 }} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}

const WEEKS = 26;
const heat = (m: number) => (m === 0 ? 0 : m < 15 ? 1 : m < 30 ? 2 : m < 60 ? 3 : 4);

export function Heatmap({ sessions, today }: { sessions: Session[]; today: Day }) {
  const [day, setDay] = useState<Day | null>(null);
  const byDay = useMemo(() => {
    const m = new Map<Day, number>();
    for (const s of sessions) m.set(s.day, (m.get(s.day) ?? 0) + s.minutes);
    return m;
  }, [sessions]);
  const first = addDays(startOfWeek(today), -7 * (WEEKS - 1));
  const weeks = Array.from({ length: WEEKS }, (_, w) => addDays(first, w * 7));
  const describe = (d: Day) => `${formatDay(d, { weekday: "long", day: "numeric", month: "long" })}: ${byDay.get(d) ? formatMinutes(byDay.get(d)!) : tr("a day off")}`;
  const active = weeks.flatMap((w) => Array.from({ length: 7 }, (_, i) => addDays(w, i))).filter((d) => byDay.get(d)).length;
  return (
    <div>
      {/* Starts scrolled to the newest week on narrow screens. */}
      <div className="flex flex-row-reverse overflow-x-auto pb-1 pr-px" onMouseLeave={() => setDay(null)}>
        <div className="grid min-w-max flex-1 grid-flow-col grid-rows-[auto_repeat(7,auto)] gap-[3px] text-[11px] text-muted-foreground" style={{ gridTemplateColumns: `auto repeat(${WEEKS}, minmax(1rem, 1fr))` }} role="img" aria-label={tr("{0} learning days in the last {1} weeks", active, WEEKS)}>
          <span />
          {[tr("Mon"), "", tr("Wed"), "", tr("Fri"), "", tr("Sun")].map((d, i) => <span key={i} className="flex items-center pr-2 leading-none">{d}</span>)}
          {weeks.map((w, wi) => [
            <span key={`${w}-m`} className="h-4 w-0 whitespace-nowrap">{(wi === 0 ? weeks[1].slice(0, 7) === w.slice(0, 7) : w.slice(0, 7) !== weeks[wi - 1].slice(0, 7)) && formatDay(w, { month: "short" })}</span>,
            ...Array.from({ length: 7 }, (_, i) => {
              const d = addDays(w, i);
              return d > today ? <span key={d} /> : <span key={d} onMouseEnter={() => setDay(d)} onClick={() => setDay(d)} className="aspect-square rounded-[3px] hover:ring-1 hover:ring-foreground" style={{ background: `var(--heat-${heat(byDay.get(d) ?? 0)})` }} />;
            }),
          ])}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[13px] text-muted-foreground">
        <span aria-live="polite">{day ? describe(day) : tr("{0} learning days in the last {1} weeks", active, WEEKS)}</span>
        <span className="flex items-center gap-1">{tr("None")}{[0, 1, 2, 3, 4].map((h) => <span key={h} className="size-3 rounded-[2px]" style={{ background: `var(--heat-${h})` }} />)}{tr("An hour or more")}</span>
      </div>
      <DataTable head={[tr("Learning day"), tr("Time")]} rows={[...byDay].filter(([d]) => d >= first).sort((a, b) => b[0].localeCompare(a[0])).map(([d, m]) => [formatDay(d, { weekday: "short", day: "numeric", month: "long" }), formatMinutes(m)])} />
    </div>
  );
}
