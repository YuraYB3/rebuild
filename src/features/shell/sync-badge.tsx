"use client";
import Link from "next/link";
import { AlertTriangle, Check, CloudOff, HardDrive, LoaderCircle } from "lucide-react";
import { Tip } from "@/components/ui/tooltip";
import { useOnline } from "@/hooks/use-data";
import { useSync, type SyncState } from "@/lib/sync/store";
import { cn, plural } from "@/lib/utils";

export function describeSync(s: SyncState, online: boolean): { label: string; detail: string; icon: typeof Check; tone?: "warn" } {
  const waiting = s.pending > 0 ? `${plural(s.pending, "change")} waiting. ` : "";
  if (s.phase === "loading") return { label: "Starting", detail: "Reading your data.", icon: LoaderCircle };
  if (s.phase === "unconfigured" || s.phase === "signed_out")
    return online
      ? { label: "On this device only", detail: s.phase === "signed_out" ? "Sign in to keep a private copy in the cloud and use RE:BUILD on other devices." : "Cloud sync isn't set up in this version of the app.", icon: HardDrive }
      : { label: "Offline", detail: "Everything you do is saved on this device.", icon: CloudOff };
  if (!online || s.phase === "offline") return { label: s.pending ? `Offline · ${s.pending} waiting` : "Offline", detail: `${waiting}Everything is saved on this device and syncs when the connection is back.`, icon: CloudOff, tone: "warn" };
  if (s.phase === "error") return { label: "Not synced", detail: s.error ?? "Something went wrong.", icon: AlertTriangle, tone: "warn" };
  if (s.phase === "syncing") return { label: "Syncing", detail: "Sending and fetching changes.", icon: LoaderCircle };
  return s.pending ? { label: "Saving", detail: waiting, icon: LoaderCircle } : { label: "Synced", detail: "All changes are in the cloud.", icon: Check };
}

export function SyncBadge({ compact }: { compact?: boolean }) {
  const s = useSync();
  const { label, detail, icon: Icon, tone } = describeSync(s, useOnline());
  return (
    <Tip label={detail} side={compact ? "right" : "top"}>
      <Link
        href="/settings#sync"
        aria-label={`${label}. ${detail}`}
        className={cn("flex h-8 min-w-0 items-center gap-2.5 rounded-md px-2 text-[13px] text-muted-foreground hover:bg-accent hover:text-foreground", compact && "w-8 justify-center px-0", tone === "warn" && "text-foreground")}
      >
        <Icon className={cn("size-4 shrink-0", Icon === LoaderCircle && "animate-spin", tone === "warn" && "text-discover")} />
        {!compact && <span className="truncate">{label}</span>}
      </Link>
    </Tip>
  );
}
