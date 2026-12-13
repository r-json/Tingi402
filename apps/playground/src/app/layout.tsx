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
  title: "Tingi402 Console — Pay-Per-Call API Billing & SLA Escrow on Stellar",
  description:
    "Institutional developer console for instant Stellar x402 micropayments, Trustless Work SLA escrow, Reflector SEP-40 pricing, and Gaian QRPh cash-out.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased selection:bg-blue-100 selection:text-blue-900">
        <CavosRootProvider>{children}</CavosRootProvider>
      </body>
    </html>
  );
}
