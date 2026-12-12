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
  title: "Tingi402 — Stellar Testnet API Monetization Playground",
  description:
    "5-line TypeScript middleware for instant Stellar x402 micropayments, Trustless Work SLA escrow, Reflector SEP-40 pricing, and Gaian QRPh cash-out.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable} dark`}>
      <body className="min-h-screen bg-[#09090b] text-zinc-100 antialiased selection:bg-emerald-500/30 selection:text-emerald-200">
        <CavosRootProvider>{children}</CavosRootProvider>
      </body>
    </html>
  );
}
