"use client";
import { ThemeProvider } from "next-themes";
import { useEffect } from "react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { dailySnapshot } from "@/lib/backup";
import { ensureSeed } from "@/lib/db/seed";
import { startSync } from "@/lib/sync/store";
import { LangRoot } from "./lang-root";
import { registerServiceWorker } from "./service-worker";
import { AchievementWatcher } from "@/features/analytics/achievement-watcher";

export function Providers({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    void ensureSeed()
      .then(() => {
        startSync();
        return dailySnapshot();
      })
      .catch((e) => console.error("Local storage is not available", e));
    registerServiceWorker();
  }, []);
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem disableTransitionOnChange>
      <TooltipProvider delayDuration={300}>
        <LangRoot>
          {children}
          <AchievementWatcher />
        </LangRoot>
        <Toaster />
      </TooltipProvider>
    </ThemeProvider>
  );
}
