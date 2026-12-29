"use client";
import { useState } from "react";
import { Plus, X } from "lucide-react";
import { DomainBrick } from "@/components/domain";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import type { Domain } from "@/lib/domains";
import { getLesson, LESSONS } from "@/lib/content";
import Link from "next/link";
import { tr } from "@/lib/i18n";

export interface PickItem { id: string; label: string; href: string; domain?: Domain }

/** Chips for linked things, with a searchable list to add more. */
export function LinkPicker({ label, value, options, onChange }: { label: string; value: string[]; options: PickItem[]; onChange: (ids: string[]) => void }) {
  const [open, setOpen] = useState(false);
  const byId = new Map(options.map((o) => [o.id, o]));
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {value.map((id) => {
        const o = byId.get(id);
        return o && (
          <span key={id} className="inline-flex h-7 max-w-full items-center gap-2 rounded-md border pl-2 text-[13px]">
            {o.domain && <DomainBrick domain={o.domain} />}
            <Link href={o.href} className="truncate hover:underline">{o.label}</Link>
            <button type="button" aria-label={tr("Remove link to {0}", o.label)} className="flex h-full items-center px-1.5 text-muted-foreground hover:text-foreground" onClick={() => onChange(value.filter((v) => v !== id))}><X className="size-3.5" /></button>
          </span>
        );
      })}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild><Button variant="ghost" size="sm" className="h-7"><Plus />{label}</Button></PopoverTrigger>
        <PopoverContent className="w-80 p-0">
          <Command>
            <CommandInput placeholder={tr("Search…")} className="h-10 text-sm" />
            <CommandList className="max-h-64">
              <CommandEmpty className="p-4 text-center text-sm text-muted-foreground">{tr("Nothing found.")}</CommandEmpty>
              {options.filter((o) => !value.includes(o.id)).map((o) => (
                <CommandItem key={o.id} value={`${o.label} ${o.id}`} onSelect={() => { onChange([...value, o.id]); setOpen(false); }}>{o.domain && <DomainBrick domain={o.domain} />}{o.label}</CommandItem>
              ))}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}

const LESSON_OPTIONS: PickItem[] = LESSONS.map((l) => ({ id: l.id, label: l.title, href: `/lesson/${l.id}`, domain: l.domain }));
export function LessonPicker({ value, onChange }: { value: string[]; onChange: (ids: string[]) => void }) {
  return <LinkPicker label={tr("Link a lesson")} value={value.filter((id) => getLesson(id))} options={LESSON_OPTIONS} onChange={onChange} />;
}
