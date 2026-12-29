import { Atom, Braces, Brain, Languages, type LucideIcon } from "lucide-react";
import { tr } from "@/lib/i18n";

export const DOMAINS = ["flutter", "english", "psychology", "discover"] as const;
export type Domain = (typeof DOMAINS)[number];

export const DOMAIN_META: Record<Domain, { label: string; short: string; href: string; color: string; icon: LucideIcon; blurb: string }> = {
  flutter: {
    get label() { return tr("Flutter & software"); },
    get short() { return tr("Flutter"); },
    href: "/flutter",
    color: "var(--flutter)",
    icon: Braces,
    get blurb() { return tr("Go below the API surface you already use, and keep what you know sharp."); },
  },
  english: {
    get label() { return tr("English"); },
    get short() { return tr("English"); },
    href: "/english",
    color: "var(--english)",
    icon: Languages,
    get blurb() { return tr("From solid B1/B2 to saying exactly what you mean at work."); },
  },
  psychology: {
    get label() { return tr("Psychology"); },
    get short() { return tr("Psychology"); },
    href: "/psychology",
    color: "var(--psychology)",
    icon: Brain,
    get blurb() { return tr("How minds work, with the evidence and its limits."); },
  },
  discover: {
    get label() { return tr("Discover"); },
    get short() { return tr("Discover"); },
    href: "/discover",
    color: "var(--discover)",
    icon: Atom,
    get blurb() { return tr("Everything else worth being curious about."); },
  },
};
