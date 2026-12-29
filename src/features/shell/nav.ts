import { Atom, BarChart3, Braces, Brain, CalendarRange, GraduationCap, Home, Languages, Library, RotateCcw, Settings, type LucideIcon } from "lucide-react";

export interface NavItem { href: string; label: string; icon: LucideIcon }

export const NAV: NavItem[][] = [
  [
    { href: "/", label: "Dashboard", icon: Home },
    { href: "/planner", label: "Planner", icon: CalendarRange },
    { href: "/review", label: "Review", icon: RotateCcw },
  ],
  [
    { href: "/learn", label: "Learning Hub", icon: GraduationCap },
    { href: "/flutter", label: "Flutter", icon: Braces },
    { href: "/english", label: "English", icon: Languages },
    { href: "/psychology", label: "Psychology", icon: Brain },
    { href: "/discover", label: "Discover", icon: Atom },
  ],
  [
    { href: "/library", label: "Library", icon: Library },
    { href: "/analytics", label: "Analytics", icon: BarChart3 },
    { href: "/settings", label: "Settings", icon: Settings },
  ],
];
export const NAV_FLAT = NAV.flat();
export const isActive = (href: string, path: string) => (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`));
