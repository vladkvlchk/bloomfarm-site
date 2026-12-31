import type { Metadata, Viewport } from "next";
import { Rethink_Sans } from "next/font/google";
import type { ReactNode } from "react";
import { siteUrl } from "../site";
import "./globals.css";

const sans = Rethink_Sans({ subsets: ["latin"], variable: "--font" });

const title = "Bloomfarm: farm DEX points while the market goes nowhere";
const description =
  "A Mac app that runs grid bots on Lighter, Entropy, RISEx and QFEX. When the price goes sideways, it trades the small moves for you, long or short.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  openGraph: { title, description, type: "website", url: "/" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#2450e2", colorScheme: "light" };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={sans.variable}>
      <body>{children}</body>
    </html>
  );
}
