"use client";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";
import { Download, LogOut, RefreshCw, Upload } from "lucide-react";
import { toast } from "sonner";
import { Page, PageHeader } from "@/components/page";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Segmented } from "@/components/ui/segmented";
import { SelectField } from "@/components/ui/select";
import { cachePages } from "@/features/shell/service-worker";
import { describeSync } from "@/features/shell/sync-badge";
import { NAV_FLAT } from "@/features/shell/nav";
import { useAutosave } from "@/hooks/use-autosave";
import { useOnline, useProfile } from "@/hooks/use-data";
import { useHydrated } from "@/hooks/use-param";
import { countRows, createBackup, importBackup, parseBackup, takeSnapshot, type Backup } from "@/lib/backup";
import { LESSONS, lessonHref } from "@/lib/content";
import { toDay } from "@/lib/dates";
import { db } from "@/lib/db";
import { patch } from "@/lib/db/repo";
import type { EnergyMode, Profile } from "@/lib/db/types";
import { MODES } from "@/lib/planner";
import { signOut, syncNow, useSync } from "@/lib/sync/store";
import { formatMinutes, plural } from "@/lib/utils";

const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
const saveProfile = (c: Partial<Pick<Profile, "name" | "recoveryStart" | "recoveryTarget" | "weeklyGoalMinutes" | "preferredMinutes" | "defaultMode">>) => patch("profile", "me", c);

function Section({ id, title, description, children }: { id?: string; title: string; description?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="grid scroll-mt-8 gap-x-10 gap-y-5 border-t py-9 md:grid-cols-[14rem_minmax(0,1fr)]">
      <div><h2 className="font-semibold">{title}</h2>{description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}</div>
      <div className="min-w-0 space-y-6">{children}</div>
    </section>
  );
}

export function SettingsPage() {
  const profile = useProfile();
  const { theme, setTheme } = useTheme();
  const ready = useHydrated();
  const name = useAutosave(profile.loaded ? profile.name : undefined, (v) => saveProfile({ name: v.trim() }));
  useEffect(() => {
    if (window.location.hash) document.querySelector(window.location.hash)?.scrollIntoView();
  }, []);
  return (
    <Page className="max-w-4xl">
      <PageHeader title="Settings" />
      <Section title="Profile" description="Shown on your dashboard.">
        <div className="grid max-w-sm gap-1.5"><Label htmlFor="name">Name</Label><Input id="name" autoComplete="given-name" value={name.value} onChange={(e) => name.onChange(e.target.value)} onBlur={() => void name.flush()} /></div>
        <div className="flex flex-wrap gap-4">
          <div className="grid gap-1.5"><Label htmlFor="r-start">Recovery began</Label><Input id="r-start" type="date" className="w-44" value={profile.recoveryStart ?? ""} onChange={(e) => void saveProfile({ recoveryStart: e.target.value || null })} /></div>
          <div className="grid gap-1.5"><Label htmlFor="r-end">Expected to take until</Label><Input id="r-end" type="date" className="w-44" min={profile.recoveryStart ?? undefined} value={profile.recoveryTarget ?? ""} onChange={(e) => void saveProfile({ recoveryTarget: e.target.value || null })} /></div>
        </div>
        <p className="text-[13px] text-muted-foreground">Both dates are optional. They only draw the recovery line on the dashboard, and you can move them whenever plans change.</p>
      </Section>
      <Section title="Appearance">
        <Segmented label="Theme" value={ready ? (theme ?? "dark") : "dark"} onChange={setTheme} options={[{ value: "dark", label: "Dark" }, { value: "light", label: "Light" }, { value: "system", label: "Same as device" }]} />
      </Section>
      <Section title="Learning" description="Used by the planner. Goals here are directions, not deadlines.">
        <div className="flex flex-wrap gap-x-6 gap-y-4">
          <div className="grid gap-1.5"><Label htmlFor="goal">Daily goal, on average</Label><SelectField id="goal" className="w-44" value={String(profile.weeklyGoalMinutes)} onChange={(v) => void saveProfile({ weeklyGoalMinutes: Number(v) })} options={[0, 105, 210, 300, 420, 630, 840].map((m) => ({ value: String(m), label: m ? `${formatMinutes(Math.round(m / 7))} a day` : "No goal" }))} /></div>
          <div className="grid gap-1.5"><Label htmlFor="duration">Preferred session</Label><SelectField id="duration" className="w-44" value={String(profile.preferredMinutes)} onChange={(v) => void saveProfile({ preferredMinutes: Number(v) })} options={[15, 20, 25, 30, 40].map((m) => ({ value: String(m), label: `${m} minutes` }))} /></div>
        </div>
        {profile.weeklyGoalMinutes > 0 && <p className="text-[13px] text-muted-foreground">That is {formatMinutes(profile.weeklyGoalMinutes)} a week. The dashboard counts the week, so one long day can cover a day off.</p>}
        <div className="grid justify-items-start gap-1.5"><span className="text-[13px] font-medium">Usual energy</span><Segmented<EnergyMode> label="Usual energy" value={profile.defaultMode} onChange={(defaultMode) => void saveProfile({ defaultMode })} options={(Object.keys(MODES) as EnergyMode[]).map((m) => ({ value: m, label: MODES[m].label }))} /><p className="text-[13px] text-muted-foreground">New days start in this mode. You can switch at any time.</p></div>
      </Section>
      <SyncSection />
      <OfflineSection />
      <BackupSection />
    </Page>
  );
}

function SyncSection() {
  const s = useSync();
  const online = useOnline();
  const { label, detail, icon: Icon } = describeSync(s, online);
  return (
    <Section id="sync" title="Account and sync" description="The device keeps a full copy. The cloud keeps your devices in step.">
      <div className="flex items-start gap-3">
        <Icon className="mt-0.5 size-[18px] text-muted-foreground" />
        <div><p className="font-medium">{label}</p><p className="text-sm text-muted-foreground">{detail}</p>{s.lastSyncedAt && s.user && <p className="mt-1 text-[13px] text-muted-foreground">Last synced {when(s.lastSyncedAt)}</p>}</div>
      </div>
      {s.user ? (
        <>
          <p className="text-sm">Signed in as <span className="font-medium">{s.user.email}</span></p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={!online || s.phase === "syncing"} onClick={() => void syncNow()}><RefreshCw />Sync now</Button>
            <ConfirmDialog
              trigger={<Button variant="ghost"><LogOut />Sign out</Button>}
              title="Sign out of this device?"
              description={s.pending > 0 ? `${plural(s.pending, "change")} on this device ${s.pending === 1 ? "is" : "are"} not in the cloud yet and will be lost. Sync or export a backup first.` : "Your data and voice recordings are removed from this device. Everything except the recordings stays in the cloud and comes back when you sign in."}
              action="Sign out"
              onConfirm={signOut}
            />
          </div>
        </>
      ) : s.phase !== "unconfigured" && s.phase !== "loading" ? (
        <Button asChild><Link href="/auth">Sign in or create an account</Link></Button>
      ) : null}
    </Section>
  );
}

function OfflineSection() {
  const [done, setDone] = useState<number | null>(null);
  const online = useOnline();
  const urls = [...NAV_FLAT.map((n) => n.href), ...LESSONS.map((l) => lessonHref(l.id))];
  const run = async () => {
    setDone(0);
    try {
      const stored = await cachePages(urls, setDone);
      toast.success(stored === urls.length ? "The whole library is ready for offline use" : `${stored} of ${urls.length} pages are ready offline`, stored === urls.length ? {} : { description: "Try again later to add the rest." });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "That didn't work. Try again.");
    }
    setDone(null);
  };
  return (
    <Section title="Offline" description="Pages you have opened already work without a connection.">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" disabled={!online || done !== null} onClick={() => void run()}><Download />{done === null ? "Download the whole library" : `Downloading ${done} of ${urls.length}`}</Button>
        <span className="text-[13px] text-muted-foreground">{plural(LESSONS.length, "lesson")}, a few megabytes</span>
      </div>
    </Section>
  );
}

function BackupSection() {
  const input = useRef<HTMLInputElement>(null);
  const [incoming, setIncoming] = useState<{ backup: Backup; from: string } | null>(null);
  const snapshots = useLiveQuery(() => db.snapshots.orderBy("id").reverse().toArray()) ?? [];

  const exportFile = async () => {
    const backup = await createBackup();
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 1)], { type: "application/json" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `rebuild-backup-${toDay()}.json` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    toast.success(`Backup with ${plural(countRows(backup), "item")} exported`);
  };
  const open = async (file: File | undefined) => {
    if (!file) return;
    try {
      setIncoming({ backup: parseBackup(await file.text()), from: file.name });
    } catch (e) {
      toast.error((e as Error).message);
    }
  };
  const restore = async (how: "merge" | "replace") => {
    if (!incoming) return;
    await takeSnapshot(); // so that a restore can itself be undone
    const n = await importBackup(incoming.backup, how);
    setIncoming(null);
    toast.success(n ? `${plural(n, "item")} restored` : "Everything in this backup was already here");
  };
  return (
    <Section title="Backup" description="Your data is yours. The file is plain JSON.">
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => void exportFile()}><Download />Export everything</Button>
        <Button variant="outline" onClick={() => input.current?.click()}><Upload />Import a backup</Button>
        <input ref={input} type="file" accept="application/json,.json" className="hidden" aria-label="Backup file" onChange={(e) => { void open(e.target.files?.[0]); e.target.value = ""; }} />
      </div>
      <div>
        <h3 className="text-sm font-medium">Automatic restore points</h3>
        <p className="mb-2 text-[13px] text-muted-foreground">One for each of the last seven days you used the app, kept on this device.</p>
        <ul className="divide-y">
          {snapshots.map((s) => (
            <li key={s.id} className="flex items-center gap-3 py-2 text-sm"><span className="flex-1">{when(s.createdAt)}<span className="text-muted-foreground"> · {plural(s.rows, "item")}</span></span><Button variant="ghost" size="sm" onClick={() => setIncoming({ backup: parseBackup(s.json), from: `the restore point of ${when(s.createdAt)}` })}>Restore</Button></li>
          ))}
        </ul>
      </div>
      <Dialog open={!!incoming} onOpenChange={(o) => !o && setIncoming(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Restore {incoming && plural(countRows(incoming.backup), "item")}?</DialogTitle><DialogDescription>From {incoming?.from}</DialogDescription></DialogHeader>
          <div className="space-y-3 text-sm">
            <p><span className="font-medium">Merge</span> adds what is missing and keeps the newer version of each item.</p>
            <p><span className="font-medium">Replace</span> makes everything match the backup, on all your signed-in devices. Items made after it are deleted. A restore point is saved first.</p>
          </div>
          <DialogFooter><Button variant="ghost" onClick={() => void restore("replace")}>Replace</Button><Button onClick={() => void restore("merge")}>Merge</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </Section>
  );
}
