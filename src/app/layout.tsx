import "./globals.css";
import "katex/dist/katex.min.css";
import type { Metadata, Viewport } from "next";
import { Amiri, Amiri_Quran } from "next/font/google";

const amiri = Amiri({
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  variable: "--font-amiri",
  display: "swap",
});
const quran = Amiri_Quran({
  subsets: ["arabic"],
  weight: "400",
  variable: "--font-quran",
  display: "swap",
});

export const metadata: Metadata = {
  title: "CBT ASAS Ganjil – SMKS NU 2 Kedungpring",
  description: "Asesmen Sumatif Akhir Semester Ganjil 2026/2027",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${amiri.variable} ${quran.variable}`}>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
