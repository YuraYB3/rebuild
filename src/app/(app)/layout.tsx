import { Suspense } from "react";
import { Page, Skeleton } from "@/components/page";
import { AppShell } from "@/features/shell/app-shell";

function Loading() {
  return <Page><Skeleton className="h-9 w-56" /><Skeleton className="mt-8 h-72" /></Page>;
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell>
      {/* Pages read tabs and open items from the address, which is only known in the browser. */}
      <Suspense fallback={<Loading />}>{children}</Suspense>
    </AppShell>
  );
}
