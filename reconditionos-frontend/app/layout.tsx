import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ReconditionOS — Inventory",
  description: "Simple inventory management for reconditioned vehicle dealerships.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}