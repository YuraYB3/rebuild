import { cn } from "@/lib/utils";
import { tr } from "@/lib/i18n";

/** Two courses of brick, one brick still to be laid. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("size-6", className)}>
      <rect x="3" y="21" width="12" height="7" rx="1.5" fill="var(--flutter)" />
      <rect x="17" y="21" width="12" height="7" rx="1.5" fill="var(--english)" />
      <rect x="10" y="12.5" width="12" height="7" rx="1.5" fill="var(--psychology)" />
      <rect x="17" y="4" width="12" height="7" rx="1.5" fill="var(--discover)" />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return <span className={cn("text-[15px] font-semibold tracking-tight", className)}>{tr("RE:BUILD")}</span>;
}
