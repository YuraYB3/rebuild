import type { Metadata } from "next";
import { FlutterPage } from "@/features/learn/flutter";

export const metadata: Metadata = { title: "Flutter" };

export default function Page() {
  return <FlutterPage />;
}
