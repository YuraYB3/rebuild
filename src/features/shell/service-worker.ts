import { toast } from "sonner";
import { tr } from "@/lib/i18n";

export function registerServiceWorker() {
  if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker
    .register(`/sw.js?v=${process.env.NEXT_PUBLIC_BUILD_ID}`, { updateViaCache: "none" })
    .then((registration) => {
      registration.addEventListener("updatefound", () => {
        const worker = registration.installing;
        worker?.addEventListener("statechange", () => {
          if (worker.state === "activated" && hadController)
            toast(tr("A new version of RE:BUILD is ready"), { duration: 15_000, action: { label: tr("Reload"), onClick: () => location.reload() } });
        });
      });
    })
    .catch((e) => console.warn("Service worker registration failed", e));
}

/** Asks the worker to store pages, with the files they need. Resolves with how many were stored. */
export async function cachePages(urls: string[], onProgress: (done: number) => void): Promise<number> {
  const worker = (await navigator.serviceWorker?.ready)?.active;
  if (!worker) throw new Error(tr("Offline storage isn't available in this browser."));
  const { port1, port2 } = new MessageChannel();
  return new Promise((resolve, reject) => {
    port1.onmessage = ({ data }: MessageEvent<{ done: number; stored?: number; error?: string }>) => {
      if (data.error) reject(new Error(data.error));
      else if (data.stored !== undefined) resolve(data.stored);
      else onProgress(data.done);
    };
    worker.postMessage({ type: "cache-pages", urls }, [port2]);
  });
}
