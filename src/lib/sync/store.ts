"use client";
import { useSyncExternalStore } from "react";
import type { User } from "@supabase/supabase-js";
import { db, getMeta, setMeta, TABLE_NAMES } from "@/lib/db";
import { onLocalWrite, pendingCount } from "@/lib/db/repo";
import { ensureSeed } from "@/lib/db/seed";
import { supabaseConfig } from "@/lib/env";
import { supabase } from "@/lib/supabase";
import { pull, push, SyncError } from "./engine";
import { tr } from "@/lib/i18n";

export type SyncPhase =
  | "loading"
  | "unconfigured" // no Supabase values in this build
  | "signed_out"
  | "syncing"
  | "synced"
  | "offline"
  | "error";

export interface SyncState {
  phase: SyncPhase;
  user: User | null;
  pending: number;
  lastSyncedAt: string | null;
  error: string | null;
}

const initial: SyncState = { phase: "loading", user: null, pending: 0, lastSyncedAt: null, error: null };
let state = initial;
const listeners = new Set<() => void>();
function set(next: Partial<SyncState>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

export function useSync(): SyncState {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => state,
    () => initial,
  );
}

const ERROR_TEXT: Record<SyncError["kind"], string> = {
  get network() { return tr("Can't reach the cloud. Changes are safe on this device and will be sent later."); },
  get auth() { return tr("Your sign-in has expired. Sign in again to continue syncing."); },
  get schema() { return tr("The Supabase project has no RE:BUILD tables yet. Run the SQL migration described in the README."); },
  get other() { return tr("The cloud refused a change. It is still saved on this device."); },
};

let timer: ReturnType<typeof setTimeout> | undefined;
let running: Promise<void> | null = null;
let again = false;

function schedule(ms = 1500) {
  clearTimeout(timer);
  timer = setTimeout(() => void syncNow(), ms);
}

/** Empties the device copy. Used when another account signs in, and on sign-out. */
export async function clearDevice() {
  const tables = [...TABLE_NAMES.map((n) => db.table(n)), db.meta, db.snapshots, db.recordings];
  await db.transaction("rw", tables, () => Promise.all(tables.map((t) => t.clear())));
}

/** Local data belongs to the first account that signs in here. A different account starts clean. */
async function claimDevice(userId: string) {
  const owner = await getMeta<string>("owner");
  if (owner && owner !== userId) {
    await clearDevice();
    await ensureSeed();
  }
  await setMeta("owner", userId);
}

let leaving = false;
export function syncNow(): Promise<void> {
  if (leaving) return Promise.resolve();
  if (running) {
    again = true;
    return running;
  }
  running = run().finally(() => {
    running = null;
    if (again) {
      again = false;
      schedule(300);
    }
  });
  return running;
}

async function run() {
  const client = supabase();
  const { user } = state;
  if (!client || !user) return void set({ pending: await pendingCount() });
  if (!navigator.onLine) return void set({ phase: "offline", pending: await pendingCount() });
  set({ phase: "syncing", error: null });
  try {
    await claimDevice(user.id);
    await pull(db, client, user.id);
    await push(db, client, user.id);
    const now = new Date().toISOString();
    await setMeta("lastSyncedAt", now);
    set({ phase: "synced", lastSyncedAt: now, pending: await pendingCount() });
  } catch (e) {
    const kind = e instanceof SyncError ? e.kind : "other";
    if (kind === "other") console.error("sync failed", e);
    set({ phase: kind === "network" ? "offline" : "error", error: ERROR_TEXT[kind], pending: await pendingCount() });
    if (kind === "network") schedule(30_000);
  }
}

let started = false;
export function startSync() {
  if (started) return;
  started = true;
  void getMeta<string>("lastSyncedAt").then((v) => v && set({ lastSyncedAt: v }));
  onLocalWrite(() => {
    void pendingCount().then((pending) => set({ pending }));
    if (state.user) schedule();
  });
  const client = supabase();
  if (!supabaseConfig || !client) {
    set({ phase: "unconfigured" });
    return;
  }
  client.auth.onAuthStateChange((_event, session) => {
    const user = session?.user ?? null;
    const changed = user?.id !== state.user?.id;
    if (user) {
      set({ user, ...(changed ? { phase: navigator.onLine ? "syncing" : "offline" } : {}) });
      if (changed) schedule(0);
    } else {
      set({ user: null, phase: "signed_out" });
    }
  });
  window.addEventListener("online", () => schedule(0));
  window.addEventListener("offline", () => state.user && set({ phase: "offline" }));
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && state.user) schedule(0);
  });
  setInterval(() => document.visibilityState === "visible" && state.user && void syncNow(), 60_000);
}

/** Signs out and removes personal data from this device. The cloud copy stays. */
export async function signOut() {
  leaving = true;
  try {
    // A sync that is still running would write the account's rows back after the clean-up.
    await running;
    await supabase()?.auth.signOut({ scope: "local" });
    await clearDevice();
    await ensureSeed();
  } finally {
    leaving = false;
  }
  set({ user: null, phase: "signed_out", pending: 0, lastSyncedAt: null, error: null });
}
