import { Atom, Braces, Brain, Languages, type LucideIcon } from "lucide-react";

export const DOMAINS = ["flutter", "english", "psychology", "discover"] as const;
export type Domain = (typeof DOMAINS)[number];

export const DOMAIN_META: Record<Domain, { label: string; short: string; href: string; color: string; icon: LucideIcon; blurb: string }> = {
  flutter: {
    label: "Flutter & software",
    short: "Flutter",
    href: "/flutter",
    color: "var(--flutter)",
    icon: Braces,
    blurb: "Go below the API surface you already use, and keep what you know sharp.",
  },
  english: {
    label: "English",
    short: "English",
    href: "/english",
    color: "var(--english)",
    icon: Languages,
    blurb: "From solid B1/B2 to saying exactly what you mean at work.",
  },
  psychology: {
    label: "Psychology",
    short: "Psychology",
    href: "/psychology",
    color: "var(--psychology)",
    icon: Brain,
    blurb: "How minds work, with the evidence and its limits.",
  },
  discover: {
    label: "Discover",
    short: "Discover",
    href: "/discover",
    color: "var(--discover)",
    icon: Atom,
    blurb: "Everything else worth being curious about.",
  },
};
