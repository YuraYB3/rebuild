import type { Metadata } from "next";
import { DiscoverPage } from "@/features/learn/discover";

export const metadata: Metadata = { title: "Discover" };

export default function Page() {
  return <DiscoverPage />;
}
