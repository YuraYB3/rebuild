import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Literata, Onest } from "next/font/google";
import "./globals.css";
import { LANG_SCRIPT } from "@/lib/i18n/script";
import { Providers } from "@/features/shell/providers";

const onest = Onest({ variable: "--font-onest", subsets: ["latin", "cyrillic"] });
const literata = Literata({ variable: "--font-literata", subsets: ["latin", "cyrillic"], style: ["normal", "italic"] });
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin", "cyrillic"], preload: false });

export const metadata: Metadata = {
  title: { default: "RE:BUILD", template: "%s · RE:BUILD" },
  description: "A personal environment for rebuilding knowledge, skills, curiosity and confidence.",
  applicationName: "RE:BUILD",
  appleWebApp: { capable: true, title: "RE:BUILD", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f5f2" },
    { media: "(prefers-color-scheme: dark)", color: "#111110" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${onest.variable} ${literata.variable} ${jetbrains.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: LANG_SCRIPT }} />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
