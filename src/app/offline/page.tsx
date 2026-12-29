import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Offline" };

export default function Page() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6">
      <h1 className="text-2xl font-semibold">This page isn&apos;t on your device yet</h1>
      <p className="mb-6 mt-2 text-muted-foreground">You&apos;re offline. Everything you have written is safe here and syncs later. To read every lesson without a connection, download the library in Settings next time you&apos;re online.</p>
      <Button asChild className="self-start"><Link href="/">Open the dashboard</Link></Button>
    </main>
  );
}
