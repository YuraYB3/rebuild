import type { Metadata } from "next";
import { Message } from "@/features/shell/message";

export const metadata: Metadata = { title: "Offline" };

export default function Page() {
  return <Message kind="offline" />;
}
