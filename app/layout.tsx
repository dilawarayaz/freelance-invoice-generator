import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "InvoiceForge — Free Freelance Invoice Generator",
  description:
    "Create a professional invoice in seconds: add line items, set tax and discounts, pick your currency, then print or save it as a PDF. Track paid and unpaid invoices. Free, no sign-up, 100% client-side — your data never leaves your browser.",
  keywords: [
    "invoice generator",
    "freelance invoice",
    "free invoice maker",
    "invoice template",
    "invoice pdf",
    "freelancer billing",
    "invoice creator",
  ],
  openGraph: {
    title: "InvoiceForge — Free Freelance Invoice Generator",
    description:
      "Professional invoices in seconds. Line items, tax, discounts, 10 currencies, print to PDF, and paid/unpaid tracking — free, no sign-up.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-900 antialiased">{children}</body>
    </html>
  );
}
