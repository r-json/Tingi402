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
  title: "Tingi402 — Pay-Per-Call API Billing & SLA Escrow on Stellar",
  description:
    "5-line TypeScript middleware for gasless Stellar x402 API micropayments, Trustless Work Soroban SLA escrow, Reflector SEP-40 FX, and anti-blind-signing QRPh cash-out.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen bg-[#F5F7FA] text-[#09090B] antialiased selection:bg-blue-100 selection:text-blue-900">
        <CavosRootProvider>{children}</CavosRootProvider>
      </body>
    </html>
  );
}
