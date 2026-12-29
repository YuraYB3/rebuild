import type { Metadata } from "next";
import { AuthPage } from "@/features/auth/auth";

export const metadata: Metadata = { title: "Sign in" };

export default function Page() {
  return <AuthPage />;
}
