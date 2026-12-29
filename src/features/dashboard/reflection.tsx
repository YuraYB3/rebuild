"use client";
import { useAutosave } from "@/hooks/use-autosave";
import { useRow } from "@/hooks/use-data";
import { Textarea } from "@/components/ui/input";
import type { Day } from "@/lib/dates";
import { create, patch, table } from "@/lib/db/repo";
import type { Reflection } from "@/lib/db/types";
import { cn } from "@/lib/utils";
import { tr } from "@/lib/i18n";

const feelings = () => [tr("Rough"), tr("Low"), tr("Okay"), tr("Good"), tr("Great")];
type Fields = Pick<Reflection, "learned" | "interesting" | "next" | "feeling">;

async function save(day: Day, changes: Partial<Fields>) {
  const current = await table("reflections").get(day);
  if (current && !current.deletedAt) await patch("reflections", day, changes);
  else await create("reflections", { day, learned: "", interesting: "", next: "", feeling: null, ...changes }, day);
}

function Answer({ day, field, label, stored }: { day: Day; field: "learned" | "interesting" | "next"; label: string; stored: string | undefined }) {
  const text = useAutosave(stored, (v) => save(day, { [field]: v }));
  return (
    <label className="grid gap-1.5">
      <span className="text-[13px] text-muted-foreground">{label}</span>
      <Textarea rows={1} className="min-h-10 font-reading text-[15px] md:text-[15px]" disabled={stored === undefined} value={text.value} onChange={(e) => text.onChange(e.target.value)} onBlur={() => void text.flush()} />
    </label>
  );
}

export function ReflectionForm({ day }: { day: Day }) {
  const row = useRow("reflections", day);
  const value = (f: "learned" | "interesting" | "next") => (row === undefined ? undefined : (row?.[f] ?? ""));
  return (
    <div className="grid gap-4">
      <fieldset>
        <legend className="mb-1.5 text-[13px] text-muted-foreground">{tr("How do you feel today?")}</legend>
        <div className="grid grid-cols-5 gap-1.5">
          {feelings().map((f, i) => (
            <button key={f} type="button" aria-pressed={row?.feeling === i + 1} onClick={() => void save(day, { feeling: row?.feeling === i + 1 ? null : i + 1 })} className={cn("h-9 rounded-md border text-[13px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground", row?.feeling === i + 1 && "border-foreground/50 bg-secondary font-medium text-foreground")}>{f}</button>
          ))}
        </div>
      </fieldset>
      <Answer day={day} field="learned" label={tr("What did I learn today?")} stored={value("learned")} />
      <Answer day={day} field="interesting" label={tr("What was interesting?")} stored={value("interesting")} />
      <Answer day={day} field="next" label={tr("What do I want to explore next?")} stored={value("next")} />
    </div>
  );
}
