"use client";
import * as React from "react";
import { Popover as P } from "radix-ui";
import { cn } from "@/lib/utils";

const Popover = P.Root;
const PopoverTrigger = P.Trigger;
function PopoverContent({ className, align = "start", sideOffset = 6, ...props }: React.ComponentProps<typeof P.Content>) {
  return (
    <P.Portal>
      <P.Content align={align} sideOffset={sideOffset} className={cn("z-50 max-w-[calc(100vw-2rem)] rounded-lg border bg-popover p-3 shadow-xl shadow-black/20 outline-none", className)} {...props} />
    </P.Portal>
  );
}
export { Popover, PopoverTrigger, PopoverContent };
