import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { CavosRootProvider } from "@/components/wallet/CavosRootProvider";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Tingi402 — Stripe for APIs Where Stripe Doesn't Work",
  description:
    "Get paid $0.01 every time someone calls your API. Built for developers in countries where Stripe doesn't work—add a 5-line paywall, auto-refund crashed jobs, and cash out via local QR rails (QRPh, PIX, PromptPay).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen bg-white text-[#0A0A0A] antialiased selection:bg-[#FFF3ED] selection:text-[#FA5D19]">
        <CavosRootProvider>{children}</CavosRootProvider>
      </body>
    </html>
  );
}
