"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Text that saves itself shortly after the last key press, on blur, and when the page is hidden.
 * While the person is typing, incoming changes don't replace the text.
 */
export function useAutosave(stored: string | undefined, save: (value: string) => unknown, delay = 600) {
  const [draft, setDraft] = useState<string | null>(null);
  const pending = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  });

  const [flush] = useState(() => async () => {
    clearTimeout(timer.current);
    const value = pending.current;
    if (value === null) return;
    pending.current = null;
    await saveRef.current(value);
    if (pending.current === null) setDraft((d) => (d === value ? null : d));
  });

  useEffect(() => {
    const onHide = () => void flush();
    window.addEventListener("pagehide", onHide);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      document.removeEventListener("visibilitychange", onHide);
      void flush();
    };
  }, [flush]);

  return {
    value: draft ?? stored ?? "",
    saving: draft !== null,
    onChange: (value: string) => {
      setDraft(value);
      pending.current = value;
      clearTimeout(timer.current);
      timer.current = setTimeout(() => void flush(), delay);
    },
    flush,
  };
}
