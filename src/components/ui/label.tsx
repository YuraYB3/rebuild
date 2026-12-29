"use client";
import * as React from "react";
import { Label as L } from "radix-ui";
import { cn } from "@/lib/utils";

function Label({ className, ...props }: React.ComponentProps<typeof L.Root>) {
  return <L.Root data-slot="label" className={cn("text-[13px] font-medium", className)} {...props} />;
}
export { Label };
