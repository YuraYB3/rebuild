"use client";
import { useEffect } from "react";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { tr } from "@/lib/i18n";

export default function ErrorPage({ error }: { error: Error }) {
  useEffect(() => console.error(error), [error]);
  return (
    <Page>
      <h1 className="text-2xl font-semibold">{tr("This page stopped working")}</h1>
      <p className="mb-6 mt-2 max-w-md text-muted-foreground">{tr("Your data is safe on this device. Reload the page. If it happens again, export a backup in Settings.")}</p>
      <Button onClick={() => window.location.reload()}>{tr("Reload")}</Button>
    </Page>
  );
}
