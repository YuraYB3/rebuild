"use client";
import * as React from "react";
import { Tooltip as T } from "radix-ui";

export const TooltipProvider = T.Provider;
export function Tip({ label, children, side = "top" }: { label: React.ReactNode; children: React.ReactNode; side?: "top" | "right" | "bottom" | "left" }) {
  return (
    <T.Root>
      <T.Trigger asChild>{children}</T.Trigger>
      <T.Portal>
        <T.Content side={side} sideOffset={6} className="z-50 max-w-64 rounded-md border bg-popover px-2.5 py-1.5 text-xs shadow-lg shadow-black/20">
          {label}
        </T.Content>
      </T.Portal>
    </T.Root>
  );
}
