import { Atom, BarChart3, Braces, Brain, CalendarRange, GraduationCap, Home, Languages, Library, RotateCcw, Settings, type LucideIcon } from "lucide-react";
import { tr } from "@/lib/i18n";

export interface NavItem { href: string; label: string; icon: LucideIcon }

export const NAV: NavItem[][] = [
  [
    { href: "/", get label() { return tr("Dashboard"); }, icon: Home },
    { href: "/planner", get label() { return tr("Planner"); }, icon: CalendarRange },
    { href: "/review", get label() { return tr("Review"); }, icon: RotateCcw },
  ],
  [
    { href: "/learn", get label() { return tr("Learning Hub"); }, icon: GraduationCap },
    { href: "/flutter", get label() { return tr("Flutter"); }, icon: Braces },
    { href: "/english", get label() { return tr("English"); }, icon: Languages },
    { href: "/psychology", get label() { return tr("Psychology"); }, icon: Brain },
    { href: "/discover", get label() { return tr("Discover"); }, icon: Atom },
  ],
  [
    { href: "/library", get label() { return tr("Library"); }, icon: Library },
    { href: "/analytics", get label() { return tr("Analytics"); }, icon: BarChart3 },
    { href: "/settings", get label() { return tr("Settings"); }, icon: Settings },
  ],
];
export const NAV_FLAT = NAV.flat();
export const isActive = (href: string, path: string) => (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`));
