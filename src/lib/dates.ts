import { lang, tr } from "@/lib/i18n";

/** A calendar day in the user's own time zone, as YYYY-MM-DD. */
export type Day = string;

export function toDay(d: Date = new Date()): Day {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Noon avoids daylight-saving edges when adding days. */
export function fromDay(day: Day): Date {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
}

export function addDays(day: Day, n: number): Day {
  const d = fromDay(day);
  d.setDate(d.getDate() + n);
  return toDay(d);
}

export function diffDays(a: Day, b: Day): number {
  return Math.round((fromDay(a).getTime() - fromDay(b).getTime()) / 86_400_000);
}

/** Monday of the week that holds `day`. */
export function startOfWeek(day: Day): Day {
  return addDays(day, -((fromDay(day).getDay() + 6) % 7));
}

export function formatDay(day: Day, options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) {
  return new Intl.DateTimeFormat(lang() === "uk" ? "uk-UA" : "en-GB", options).format(fromDay(day));
}

export function relativeDay(iso: string, today: Day = toDay()): string {
  const n = diffDays(toDay(new Date(iso)), today);
  if (n === 0) return tr("today");
  if (n === 1) return tr("tomorrow");
  if (n === -1) return tr("yesterday");
  return n > 0 ? tr("in {0} days", n) : tr("{0} days ago", -n);
}
