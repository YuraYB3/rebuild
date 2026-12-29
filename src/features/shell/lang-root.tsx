"use client";
import { Fragment, useEffect, useLayoutEffect, useSyncExternalStore } from "react";
import { LESSONS } from "@/lib/content";
import { activate, preferredLang, subscribeLang, tr } from "@/lib/i18n";

const translateTitle = () => {
  const [name, ...rest] = document.title.split(" · ");
  const lesson = LESSONS.find((l) => location.pathname === `/lesson/${l.id}`);
  const title = [lesson?.title ?? tr(name), ...rest].join(" · ");
  if (title !== document.title) document.title = title;
};

/** Everything below is mounted again when the language changes, so `tr` can be a plain function. */
export function LangRoot({ children }: { children: React.ReactNode }) {
  const lang = useSyncExternalStore(subscribeLang, preferredLang, () => "en" as const);
  activate(lang);
  useLayoutEffect(() => {
    document.documentElement.lang = lang;
    if (lang === preferredLang()) delete document.documentElement.dataset.lang;
  }, [lang]);
  // Next.js writes the English title of each page into <head>.
  useEffect(() => {
    if (lang === "en") return;
    translateTitle();
    const watch = new MutationObserver(translateTitle);
    watch.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => watch.disconnect();
  }, [lang]);
  return <Fragment key={lang}>{children}</Fragment>;
}
