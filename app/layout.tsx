import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Procurement Tracker",
  description: "Track purchase orders, receipts, card purchases and labor against project budgets.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="topbar">
          <Link href="/" className="brand">
            Procurement Tracker
          </Link>
        </header>
        <main className="page-shell">{children}</main>
      </body>
    </html>
  );
}
