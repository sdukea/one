import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Mona_Sans } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const mona = Mona_Sans({ subsets: ["latin"], axes: ["wdth"], variable: "--font-mona", display: "swap" });
const code = JetBrains_Mono({ subsets: ["latin"], variable: "--font-code", display: "swap", preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "ONE | Finish what you’re building", template: "%s | ONE" },
  description:
    "ONE helps developers stay committed to one project, put new ideas somewhere safe, and actually ship.",
  openGraph: { siteName: "ONE", type: "website" },
};

export const viewport: Viewport = { themeColor: "#13211d" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${mona.variable} ${code.variable}`}>
      <body>{children}</body>
    </html>
  );
}
