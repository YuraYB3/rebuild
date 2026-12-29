import type { Metadata } from "next";
import { PsychologyPage } from "@/features/learn/psychology";

export const metadata: Metadata = { title: "Psychology" };

export default function Page() {
  return <PsychologyPage />;
}
