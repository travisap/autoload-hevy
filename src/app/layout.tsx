import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Outfit } from "next/font/google";
import "./globals.css";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

const barlow = Barlow_Condensed({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: "AutoLoad · Progressive Overload for Hevy",
  description:
    "Independent Hevy companion. Set your Training 1RM and intensity ramp; AutoLoad pre-calculates every set, rep, and bar weight and advances your rolling Hevy routine after each session.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0B0F17",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${outfit.variable} ${barlow.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}
