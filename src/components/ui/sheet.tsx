"use client";
import * as React from "react";
import { Dialog as D } from "radix-ui";
import { cn } from "@/lib/utils";
import { overlayClass } from "./dialog";

const Sheet = D.Root;
const SheetTrigger = D.Trigger;
const SheetTitle = D.Title;
const SheetClose = D.Close;

function SheetContent({ className, children, ...props }: React.ComponentProps<typeof D.Content>) {
  return (
    <D.Portal>
      <D.Overlay className={overlayClass} />
      <D.Content
        aria-describedby={undefined}
        className={cn(
          "fixed inset-x-0 bottom-0 z-50 max-h-[85dvh] overflow-y-auto rounded-t-xl border-t bg-popover p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] duration-200 data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom",
          className,
        )}
        {...props}
      >
        {children}
      </D.Content>
    </D.Portal>
  );
}
export { Sheet, SheetTrigger, SheetContent, SheetTitle, SheetClose };
