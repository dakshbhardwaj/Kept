import type { Metadata } from "next";
import "./globals.css";
import { KeptProvider } from "@/lib/store";

export const metadata: Metadata = {
  title: "Kept — the AI that remembers what your team actually said",
  description:
    "Kept holds your team's full meeting history in memory and catches broken promises, contradictions, and open commitments a single summary would miss.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-neutral-950 text-neutral-100 font-sans">
        <KeptProvider>{children}</KeptProvider>
      </body>
    </html>
  );
}
