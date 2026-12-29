"use client";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { tr } from "@/lib/i18n";

/** A page with nothing but a short explanation and a way back. */
export function Message({ kind }: { kind: "missing" | "offline" }) {
  const missing = kind === "missing";
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6">
      <h1 className="text-2xl font-semibold">{missing ? tr("There is nothing at this address") : tr("This page isn't on your device yet")}</h1>
      <p className="mb-6 mt-2 text-muted-foreground">{missing ? tr("The link may be old, or mistyped.") : tr("You're offline. Everything you have written is safe here and syncs later. To read every lesson without a connection, download the library in Settings next time you're online.")}</p>
      <Button asChild className="self-start"><Link href="/">{tr("Open the dashboard")}</Link></Button>
    </main>
  );
}
