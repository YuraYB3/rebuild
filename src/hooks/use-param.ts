"use client";
import { useCallback, useSyncExternalStore } from "react";
import { usePathname, useSearchParams } from "next/navigation";

const none = () => () => undefined;
/** False while the static HTML is being hydrated, true right after. */
export function useHydrated() {
  return useSyncExternalStore(none, () => true, () => false);
}

/** A value kept in the address, so that tabs and open items can be linked, and Back works. */
export function useParam(name: string): [string | null, (value: string | null, others?: Record<string, string | null>) => void] {
  const params = useSearchParams();
  const path = usePathname();
  const set = useCallback(
    (value: string | null, others: Record<string, string | null> = {}) => {
      const next = new URLSearchParams(window.location.search);
      for (const [k, v] of Object.entries({ ...others, [name]: value })) if (v) next.set(k, v); else next.delete(k);
      const query = next.toString();
      window.history.pushState(null, "", query ? `${path}?${query}` : path);
    },
    [name, path],
  );
  return [params.get(name), set];
}
