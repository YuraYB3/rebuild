import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6">
      <h1 className="text-2xl font-semibold">There is nothing at this address</h1>
      <p className="mb-6 mt-2 text-muted-foreground">The link may be old, or mistyped.</p>
      <Button asChild className="self-start"><Link href="/">Open the dashboard</Link></Button>
    </main>
  );
}
