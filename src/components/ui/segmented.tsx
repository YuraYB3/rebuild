"use client";
import { ToggleGroup as G } from "radix-ui";
import { cn } from "@/lib/utils";

/** One choice out of a few, always visible. */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
  disabled,
}: {
  value: T;
  onChange: (value: T) => void;
  options: readonly { value: T; label: string }[];
  label: string;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <G.Root
      type="single"
      disabled={disabled}
      value={value}
      onValueChange={(v) => v && onChange(v as T)}
      aria-label={label}
      className={cn("inline-flex rounded-md border bg-card p-0.5", className)}
    >
      {options.map((o) => (
        <G.Item
          key={o.value}
          value={o.value}
          className="flex-1 whitespace-nowrap rounded-sm px-3 py-1.5 text-[13px] text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-[state=on]:bg-secondary data-[state=on]:font-medium data-[state=on]:text-foreground"
        >
          {o.label}
        </G.Item>
      ))}
    </G.Root>
  );
}
