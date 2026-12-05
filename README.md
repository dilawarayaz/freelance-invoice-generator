# InvoiceForge — Free Freelance Invoice Generator

Create a professional invoice in seconds. **InvoiceForge** is a free, no-sign-up invoice maker for freelancers: add line items, set tax and discounts, pick your currency, then print it or save it as a PDF — and keep track of what's paid and what's still owed.

**Live demo:** https://freelance-invoice-generator-bay.vercel.app/

## Features

- **Live A4-style invoice preview** — the invoice updates as you type, with your details, client details, dates and a due-date badge (Due in X days / Overdue)
- **Line items** — add, edit and remove items with quantity × rate; amounts and totals calculate instantly
- **Tax & discount** — percentage tax / VAT and discount applied automatically, with a clear subtotal → discount → tax → total breakdown
- **10 currencies** — USD, EUR, GBP, PKR, INR, AED, SAR, CAD, AUD, JPY with proper locale formatting
- **Download / Print PDF** — one click opens the print dialog; choose “Save as PDF” for a clean, print-ready invoice
- **Invoice history** — save invoices as Draft, Unpaid or Paid, load them back to edit, and see totals at a glance: total invoiced, paid, and outstanding
- **Copy summary** — one-click plain-text summary of the invoice, ready to paste into an email or chat
- **Auto-saved draft** — your in-progress invoice is saved in your browser, so you can close the tab and come back
- **100% private** — everything runs client-side; your invoices never leave your browser

## Tech stack

- Next.js 14 (App Router) + React 18 + TypeScript
- Tailwind CSS
- No backend, no API keys, no dependencies beyond React/Next

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000

## Build

```bash
npm run build
npm start
```
