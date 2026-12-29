import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { tr } from "./i18n";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export { plural } from "./i18n";

/** 95 -> "1 h 35 min" */
export function formatMinutes(total: number) {
  const m = Math.round(total);
  if (m < 60) return tr("{0} min", m);
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest ? tr("{0} h {1} min", h, rest) : tr("{0} h", h);
}
