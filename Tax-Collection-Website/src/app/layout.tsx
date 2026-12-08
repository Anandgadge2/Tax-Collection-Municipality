import type { Metadata } from "next";
import QueryProvider from "@/components/QueryProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "CivicTax — Municipal Officer Command Center & WhatsApp Pay",
  description:
    "Municipal tax collection command center for Property Tax, Shop Rent Tax, Water & Trade License fees with WhatsApp Chatbot sync.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased selection:bg-emerald-500/20 selection:text-emerald-900">
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
