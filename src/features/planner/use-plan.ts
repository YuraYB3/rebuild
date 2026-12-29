"use client";
import { useEffect, useMemo } from "react";
import { DOMAINS } from "@/lib/domains";
import { LESSONS } from "@/lib/content";
import { addDays, type Day } from "@/lib/dates";
import { db } from "@/lib/db";
import { create, newId, patch, table } from "@/lib/db/repo";
import type { EnergyMode, Plan, PlanItem } from "@/lib/db/types";
import { alternatives, generatePlan, MODES, type PlannerInput } from "@/lib/planner";
import { minutesByDomain } from "@/lib/stats";
import { isDue } from "@/lib/srs";
import { useProfile, useProgressMap, useRow, useRows } from "@/hooks/use-data";

const EPOCH = "1970-01-01T00:00:00.000Z";

export function usePlan(day: Day | null) {
  const profile = useProfile();
  const progress = useProgressMap();
  const sessions = useRows("sessions");
  const vocab = useRows("vocab");
  const plan = useRow("plans", day);
  const yesterday = useRow("plans", day ? addDays(day, -1) : null);

  const input = useMemo((): Omit<PlannerInput, "mode" | "seed"> | null => {
    if (!day || !progress || !sessions || !vocab || !profile.loaded) return null;
    return {
      lessons: LESSONS,
      progress,
      dueVocab: vocab.filter((v) => isDue(v.dueAt)).length,
      recent: minutesByDomain(sessions, addDays(day, -6), day),
      preferredMinutes: profile.preferredMinutes,
    };
  }, [day, progress, sessions, vocab, profile.loaded, profile.preferredMinutes]);

  const carried = useMemo(() => yesterday?.items.filter((i) => i.status === "postponed"), [yesterday]);

  useEffect(() => {
    if (!day || !input || plan !== null || yesterday === undefined) return;
    const mode = profile.defaultMode;
    const items = generatePlan({ ...input, mode, seed: day, carried });
    // A suggestion, not an edit. With the epoch as its time, a plan from another device always wins.
    const row: Plan = { id: day, day, mode, items, createdAt: EPOCH, updatedAt: EPOCH, deletedAt: null, dirty: 0 };
    void db.plans.add(row).catch(() => undefined);
  }, [day, input, plan, yesterday, carried, profile.defaultMode]);

  const actions = useMemo(() => {
    if (!day) return null;
    const edit = async (fn: (items: PlanItem[]) => PlanItem[]) => {
      const current = await table("plans").get(day);
      if (current) await patch("plans", day, { items: fn(current.items) });
    };
    const change = (id: string, c: Partial<PlanItem>) => edit((items) => items.map((i) => (i.id === id ? { ...i, ...c } : i)));
    return {
      async setMode(mode: EnergyMode, shuffle = false) {
        if (!input) return;
        const current = await table("plans").get(day);
        const kept = current?.items.filter((i) => i.status === "done") ?? [];
        const fresh = generatePlan({ ...input, mode, seed: shuffle ? newId() : `${day}:${mode}`, carried });
        const items = [...kept, ...fresh.filter((i) => !kept.some((k) => k.id === i.id))];
        if (current) await patch("plans", day, { mode, items });
        else await create("plans", { day, mode, items }, day);
      },
      setMinutes: (id: string, minutes: number) => change(id, { minutes }),
      postpone: (id: string) => change(id, { status: "postponed" }),
      restore: (id: string) => change(id, { status: "planned" }),
      replace: (id: string, next: PlanItem) => edit((items) => items.map((i) => (i.id === id ? next : i))),
      add: (next: PlanItem) => edit((items) => [...items, next]),
      remove: (id: string) => edit((items) => items.filter((i) => i.id !== id)),
      /** Counts the planned minutes as learning time, for work done without the timer. */
      async complete(item: PlanItem) {
        await change(item.id, { status: "done" });
        await create("sessions", { domain: item.domain, title: item.title, lessonId: item.lessonId, minutes: item.minutes, day, startedAt: new Date().toISOString() }, `plan:${day}:${item.id}`);
      },
      async undoComplete(item: PlanItem) {
        await change(item.id, { status: "planned" });
        const { remove } = await import("@/lib/db/repo");
        await remove("sessions", `plan:${day}:${item.id}`);
      },
    };
  }, [day, input, carried]);

  const optionsFor = (item: PlanItem) => (input && plan ? alternatives({ ...input, mode: plan.mode, seed: `${day}:swap` }, item, plan.items) : []);

  return { ready: !!(plan && input), plan, actions, optionsFor, modes: MODES, domains: DOMAINS };
}
