import type { Metadata } from "next";
import { Inter, Oswald } from "next/font/google";
import "./globals.css";
import { absoluteUrl } from "@/lib/utils";
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const oswald = Oswald({ subsets: ["latin"], variable: "--font-oswald" });
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "Romanews24 | Tutto il mondo giallorosso", template: "%s | Romanews24" },
  description: "Notizie, calciomercato, partite e approfondimenti sull'AS Roma. Il cuore giallorosso, ogni giorno.",
  openGraph: { type: "website", locale: "it_IT", siteName: "Romanews24", title: "Romanews24", description: "Tutto il mondo giallorosso", url: absoluteUrl("/") },
  twitter: { card: "summary_large_image" },
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="it"><body className={`${inter.variable} ${oswald.variable} font-sans`}>{children}</body></html>;
}
