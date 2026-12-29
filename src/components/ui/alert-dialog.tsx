"use client";
import * as React from "react";
import { AlertDialog as A } from "radix-ui";
import { cn } from "@/lib/utils";
import { buttonVariants } from "./button";
import { overlayClass } from "./dialog";
import { tr } from "@/lib/i18n";

/** Confirmation for steps that remove something. */
export function ConfirmDialog({
  trigger,
  title,
  description,
  action,
  onConfirm,
}: {
  trigger: React.ReactNode;
  title: string;
  description: React.ReactNode;
  action: string;
  onConfirm: () => void | Promise<void>;
}) {
  return (
    <A.Root>
      <A.Trigger asChild>{trigger}</A.Trigger>
      <A.Portal>
        <A.Overlay className={overlayClass} />
        <A.Content className="fixed left-1/2 top-1/2 z-50 grid w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 gap-5 rounded-xl border bg-popover p-6 shadow-2xl shadow-black/30">
          <div className="grid gap-1.5">
            <A.Title className="text-base font-semibold">{title}</A.Title>
            <A.Description className="text-sm text-muted-foreground">{description}</A.Description>
          </div>
          <div className="flex justify-end gap-2">
            <A.Cancel className={cn(buttonVariants({ variant: "ghost" }))}>{tr("Cancel")}</A.Cancel>
            <A.Action className={cn(buttonVariants({ variant: "destructive" }))} onClick={() => void onConfirm()}>
              {action}
            </A.Action>
          </div>
        </A.Content>
      </A.Portal>
    </A.Root>
  );
}
