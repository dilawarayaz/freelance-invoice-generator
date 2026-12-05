export type CurrencyCode =
  | "USD"
  | "EUR"
  | "GBP"
  | "PKR"
  | "INR"
  | "AED"
  | "SAR"
  | "CAD"
  | "AUD"
  | "JPY";

export const CURRENCIES: { code: CurrencyCode; label: string; locale: string }[] = [
  { code: "USD", label: "US Dollar ($)", locale: "en-US" },
  { code: "EUR", label: "Euro (€)", locale: "de-DE" },
  { code: "GBP", label: "British Pound (£)", locale: "en-GB" },
  { code: "PKR", label: "Pakistani Rupee (Rs)", locale: "en-PK" },
  { code: "INR", label: "Indian Rupee (₹)", locale: "en-IN" },
  { code: "AED", label: "UAE Dirham (AED)", locale: "en-AE" },
  { code: "SAR", label: "Saudi Riyal (SR)", locale: "en-SA" },
  { code: "CAD", label: "Canadian Dollar (C$)", locale: "en-CA" },
  { code: "AUD", label: "Australian Dollar (A$)", locale: "en-AU" },
  { code: "JPY", label: "Japanese Yen (¥)", locale: "ja-JP" },
];

export interface LineItem {
  id: string;
  description: string;
  qty: number;
  rate: number;
}

export interface InvoiceData {
  fromName: string;
  fromEmail: string;
  fromAddress: string;
  clientName: string;
  clientEmail: string;
  clientAddress: string;
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  currency: CurrencyCode;
  taxRate: number;
  discountRate: number;
  paymentTerms: string;
  notes: string;
  paymentDetails: string;
  items: LineItem[];
}

export type InvoiceStatus = "Draft" | "Unpaid" | "Paid";

export interface SavedInvoice {
  id: string;
  data: InvoiceData;
  total: number;
  status: InvoiceStatus;
  savedAt: string;
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

export function emptyItem(): LineItem {
  return { id: uid(), description: "", qty: 1, rate: 0 };
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function addDaysISO(iso: string, days: number): string {
  const d = new Date(iso + "T00:00:00");
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function defaultInvoice(number: string): InvoiceData {
  const today = todayISO();
  return {
    fromName: "",
    fromEmail: "",
    fromAddress: "",
    clientName: "",
    clientEmail: "",
    clientAddress: "",
    invoiceNumber: number,
    issueDate: today,
    dueDate: addDaysISO(today, 14),
    currency: "USD",
    taxRate: 0,
    discountRate: 0,
    paymentTerms: "Payment due within 14 days",
    notes: "Thank you for your business!",
    paymentDetails: "",
    items: [
      { id: uid(), description: "Website design & development", qty: 1, rate: 500 },
      { id: uid(), description: "Revisions & support (hours)", qty: 2, rate: 40 },
    ],
  };
}

export interface Totals {
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  total: number;
}

export function calcTotals(inv: InvoiceData): Totals {
  const subtotal = inv.items.reduce(
    (sum, it) => sum + (Number(it.qty) || 0) * (Number(it.rate) || 0),
    0
  );
  const discountAmount = (subtotal * (Number(inv.discountRate) || 0)) / 100;
  const taxable = Math.max(0, subtotal - discountAmount);
  const taxAmount = (taxable * (Number(inv.taxRate) || 0)) / 100;
  const total = taxable + taxAmount;
  return { subtotal, discountAmount, taxAmount, total };
}

export function formatMoney(amount: number, currency: CurrencyCode): string {
  const c = CURRENCIES.find((x) => x.code === currency) ?? CURRENCIES[0];
  try {
    return new Intl.NumberFormat(c.locale, {
      style: "currency",
      currency: c.code,
    }).format(amount);
  } catch {
    return `${c.code} ${amount.toFixed(2)}`;
  }
}

export function formatDate(iso: string): string {
  if (!iso) return "—";
  const d = new Date(iso + "T00:00:00");
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function daysUntil(iso: string): number {
  if (!iso) return 0;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const d = new Date(iso + "T00:00:00");
  return Math.round((d.getTime() - now.getTime()) / 86400000);
}

export function buildSummary(inv: InvoiceData): string {
  const t = calcTotals(inv);
  const lines = inv.items
    .filter((it) => it.description.trim())
    .map(
      (it) =>
        `- ${it.description} (${it.qty} × ${formatMoney(it.rate, inv.currency)}) = ${formatMoney(
          it.qty * it.rate,
          inv.currency
        )}`
    )
    .join("\n");
  return [
    `INVOICE ${inv.invoiceNumber}`,
    `${inv.fromName || "Freelancer"} → ${inv.clientName || "Client"}`,
    `Issued: ${formatDate(inv.issueDate)} · Due: ${formatDate(inv.dueDate)}`,
    ``,
    lines,
    ``,
    `Subtotal: ${formatMoney(t.subtotal, inv.currency)}`,
    ...(t.discountAmount > 0
      ? [`Discount (${inv.discountRate}%): -${formatMoney(t.discountAmount, inv.currency)}`]
      : []),
    ...(t.taxAmount > 0
      ? [`Tax (${inv.taxRate}%): ${formatMoney(t.taxAmount, inv.currency)}`]
      : []),
    `TOTAL DUE: ${formatMoney(t.total, inv.currency)}`,
    ...(inv.paymentDetails ? [``, `Pay via: ${inv.paymentDetails}`] : []),
  ].join("\n");
}
