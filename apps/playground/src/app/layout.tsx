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
  title: "Tingi402 — Get Paid $0.01 Per API Call Without Stripe",
  description:
    "Stripe for APIs — built for developers in countries where Stripe doesn't work. Charge $0.01 per request in 5 lines, auto-refund crashed jobs, and cash out safely to local QR rails.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen bg-[#F8FAFC] text-[#09090B] antialiased selection:bg-blue-100 selection:text-blue-900">
        <CavosRootProvider>{children}</CavosRootProvider>
      </body>
    </html>
  );
}
