import type { Metadata } from "next";
import { EnglishPage } from "@/features/english/english";

export const metadata: Metadata = { title: "English" };

export default function Page() {
  return <EnglishPage />;
}
