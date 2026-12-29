import type { Metadata } from "next";
import { LearningHub } from "@/features/learn/hub";

export const metadata: Metadata = { title: "Learning Hub" };

export default function Page() {
  return <LearningHub />;
}
