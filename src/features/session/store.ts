"use client";
import { useSyncExternalStore } from "react";
import type { Domain } from "@/lib/domains";
import { create, patch, table } from "@/lib/db/repo";
import { toDay } from "@/lib/dates";

/** The running timer. Kept in localStorage so that it survives a refresh. Belongs to this device only. */
export interface ActiveSession {
  title: string;
  domain: Domain;
  lessonId: string | null;
  href: string;
  /** Item of today's plan that this session completes. */
  planItemId: string | null;
  targetMinutes: number;
  startedAt: string;
  /** Milliseconds counted before the last start. */
  elapsed: number;
  /** Null while paused. */
  runningSince: number | null;
}

const KEY = "rebuild:session";
const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cached: ActiveSession | null = null;

function read(): ActiveSession | null {
  const raw = localStorage.getItem(KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      cached = raw ? (JSON.parse(raw) as ActiveSession) : null;
    } catch {
      cached = null;
    }
  }
  return cached;
}
function write(s: ActiveSession | null) {
  if (s) localStorage.setItem(KEY, JSON.stringify(s));
  else localStorage.removeItem(KEY);
  listeners.forEach((l) => l());
}

export function useActiveSession() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      window.addEventListener("storage", l);
      return () => {
        listeners.delete(l);
        window.removeEventListener("storage", l);
      };
    },
    read,
    () => null,
  );
}

export const elapsedMs = (s: ActiveSession, now = Date.now()) => s.elapsed + (s.runningSince ? Math.max(0, now - s.runningSince) : 0);

export function startSession(s: Pick<ActiveSession, "title" | "domain" | "href" | "targetMinutes"> & { lessonId?: string | null; planItemId?: string | null }) {
  write({ lessonId: null, planItemId: null, ...s, startedAt: new Date().toISOString(), elapsed: 0, runningSince: Date.now() });
}
export function pauseSession() {
  const s = read();
  if (s?.runningSince) write({ ...s, elapsed: elapsedMs(s), runningSince: null });
}
export function resumeSession() {
  const s = read();
  if (s && !s.runningSince) write({ ...s, runningSince: Date.now() });
}
export const discardSession = () => write(null);

/** Saves the time, and ticks off the plan item that the session was for. */
export async function finishSession(minutes: number, completeLesson: boolean) {
  const s = read();
  if (!s) return;
  const day = toDay(new Date(s.startedAt));
  await create("sessions", { domain: s.domain, title: s.title, lessonId: s.lessonId, minutes, day, startedAt: s.startedAt });
  if (s.planItemId) {
    const plan = await table("plans").get(day);
    if (plan) await patch("plans", day, { items: plan.items.map((i) => (i.id === s.planItemId ? { ...i, status: "done" as const } : i)) });
  }
  if (completeLesson && s.lessonId) {
    const { completeLesson: complete } = await import("@/features/lesson/actions");
    await complete(s.lessonId);
  }
  write(null);
}
