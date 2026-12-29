import { DOMAIN_META, type Domain } from "@/lib/domains";
import { cn } from "@/lib/utils";

/** The brick: the one mark that stands for a subject everywhere in the app. */
export function DomainBrick({ domain, className }: { domain: Domain; className?: string }) {
  return <span aria-hidden className={cn("inline-block h-2 w-3.5 shrink-0 rounded-[2px]", className)} style={{ background: DOMAIN_META[domain].color }} />;
}

export function DomainTag({ domain, className }: { domain: Domain; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-[13px] text-muted-foreground", className)}>
      <DomainBrick domain={domain} />
      {DOMAIN_META[domain].short}
    </span>
  );
}
