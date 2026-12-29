"use client";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { useActivity, useRows } from "@/hooks/use-data";
import { create } from "@/lib/db/repo";
import { achievements } from "@/lib/stats";
import { useSync } from "@/lib/sync/store";

/** Records an achievement once, at the moment it is reached, and mentions it quietly. */
export function AchievementWatcher() {
  const activity = useActivity();
  const unlocked = useRows("achievements");
  const { phase } = useSync();
  const handled = useRef(new Set<string>());
  const settled = phase !== "loading" && phase !== "syncing";

  useEffect(() => {
    // While data is still arriving from another device, its unlocks may arrive last.
    if (!activity || !unlocked || !settled) return;
    const known = new Set(unlocked.map((u) => u.id));
    for (const a of achievements(activity)) {
      if (a.value < a.target || known.has(a.id) || handled.current.has(a.id)) continue;
      handled.current.add(a.id);
      void create("achievements", { unlockedAt: new Date().toISOString() }, a.id);
      toast(a.title, { description: a.description });
    }
  }, [activity, unlocked, settled]);
  return null;
}
