import { UK, UK_NOUNS } from "./uk";

/**
 * The interface language. The English text is the key, so the code stays readable and a missing
 * translation falls back to English. `tests/unit/i18n.test.ts` checks that nothing is missing.
 * Pages are built in English. <LangRoot> switches them in the browser and mounts them again, so
 * components can call `tr` without subscribing to anything.
 */
export type Lang = "en" | "uk";
export const LANG_KEY = "rebuild:lang";

let current: Lang = "en";
const listeners = new Set<() => void>();

export const lang = () => current;
export const activate = (l: Lang) => {
  current = l;
};

/** What the person chose, or Ukrainian when the browser lists it among its languages. */
export function preferredLang(): Lang {
  const saved = localStorage.getItem(LANG_KEY);
  if (saved === "en" || saved === "uk") return saved;
  return navigator.languages.some((l) => l.toLowerCase().startsWith("uk")) ? "uk" : "en";
}
export function setLang(l: Lang) {
  localStorage.setItem(LANG_KEY, l);
  listeners.forEach((f) => f());
}
export function subscribeLang(f: () => void) {
  listeners.add(f);
  window.addEventListener("storage", f);
  return () => {
    listeners.delete(f);
    window.removeEventListener("storage", f);
  };
}

/** 1 слово, 2 слова, 5 слів. */
export function ukForm(n: number, [one, few, many]: readonly string[]) {
  const d = Math.abs(n) % 10;
  const h = Math.abs(n) % 100;
  if (d === 1 && h !== 11) return one;
  return d >= 2 && d <= 4 && (h < 12 || h > 14) ? few : many;
}

/** `{0}` is the first argument. In Ukrainian, `{0|слово|слова|слів}` is the form that fits it. */
export function tr(text: string, ...args: (string | number | null | undefined)[]): string {
  const pattern = current === "uk" ? (UK[text] ?? text) : text;
  if (!args.length) return pattern;
  return pattern.replace(/\{(\d)(?:\|([^}]*))?\}/g, (_, i: string, forms?: string) => (forms ? ukForm(Number(args[Number(i)]), forms.split("|")) : String(args[Number(i)] ?? "")));
}

export function plural(n: number, one: string, many = `${one}s`) {
  if (current === "uk" && UK_NOUNS[one]) return `${n.toLocaleString("uk")} ${ukForm(n, UK_NOUNS[one])}`;
  return `${n.toLocaleString("en")} ${n === 1 ? one : many}`;
}
