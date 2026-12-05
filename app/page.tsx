"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CURRENCIES,
  InvoiceData,
  InvoiceStatus,
  SavedInvoice,
  addDaysISO,
  buildSummary,
  calcTotals,
  daysUntil,
  defaultInvoice,
  emptyItem,
  formatDate,
  formatMoney,
  todayISO,
  uid,
} from "@/lib/invoice";

const DRAFT_KEY = "invoiceforge-draft-v1";
const HISTORY_KEY = "invoiceforge-history-v1";
const COUNTER_KEY = "invoiceforge-counter-v1";

function nextInvoiceNumber(): string {
  try {
    const raw = localStorage.getItem(COUNTER_KEY);
    const n = raw ? parseInt(raw, 10) + 1 : 1;
    localStorage.setItem(COUNTER_KEY, String(n));
    return `INV-${String(n).padStart(4, "0")}`;
  } catch {
    return `INV-${Date.now().toString().slice(-6)}`;
  }
}

function loadDraft(): InvoiceData {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as InvoiceData;
      if (parsed && Array.isArray(parsed.items) && parsed.items.length > 0) return parsed;
    }
  } catch {
    /* ignore */
  }
  return defaultInvoice("INV-0001");
}

function loadHistory(): SavedInvoice[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SavedInvoice[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    /* ignore */
  }
  return [];
}

const inputCls =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";
const labelCls = "mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500";

function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-base font-bold text-slate-900">{title}</h2>
      {hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

export default function Home() {
  const [inv, setInv] = useState<InvoiceData | null>(null);
  const [history, setHistory] = useState<SavedInvoice[]>([]);
  const [savedMsg, setSavedMsg] = useState("");
  const [copied, setCopied] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setInv(loadDraft());
    setHistory(loadHistory());
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded || !inv) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(inv));
    } catch {
      /* ignore */
    }
  }, [inv, loaded]);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    } catch {
      /* ignore */
    }
  }, [history, loaded]);

  const totals = useMemo(() => (inv ? calcTotals(inv) : null), [inv]);

  const stats = useMemo(() => {
    const invoiced = history.reduce((s, h) => s + h.total, 0);
    const paid = history.filter((h) => h.status === "Paid").reduce((s, h) => s + h.total, 0);
    return { invoiced, paid, outstanding: invoiced - paid, count: history.length };
  }, [history]);

  if (!inv || !totals) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-10">
        <p className="text-slate-500">Loading InvoiceForge…</p>
      </main>
    );
  }

  const set = <K extends keyof InvoiceData>(key: K, value: InvoiceData[K]) =>
    setInv((prev) => (prev ? { ...prev, [key]: value } : prev));

  const setItem = (id: string, patch: Partial<InvoiceData["items"][number]>) =>
    setInv((prev) =>
      prev
        ? { ...prev, items: prev.items.map((it) => (it.id === id ? { ...it, ...patch } : it)) }
        : prev
    );

  const dueIn = daysUntil(inv.dueDate);
  const dueLabel =
    dueIn < 0 ? `Overdue by ${-dueIn} day${-dueIn === 1 ? "" : "s"}` : dueIn === 0 ? "Due today" : `Due in ${dueIn} day${dueIn === 1 ? "" : "s"}`;

  const saveInvoice = (status: InvoiceStatus) => {
    const entry: SavedInvoice = {
      id: uid(),
      data: inv,
      total: totals.total,
      status,
      savedAt: new Date().toISOString(),
    };
    setHistory((h) => [entry, ...h]);
    setSavedMsg(
      status === "Paid"
        ? `Invoice ${inv.invoiceNumber} saved as Paid ✅`
        : `Invoice ${inv.invoiceNumber} saved (${status}) ✅`
    );
    setTimeout(() => setSavedMsg(""), 4000);
  };

  const newInvoice = () => {
    setInv(defaultInvoice(nextInvoiceNumber()));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const copySummary = async () => {
    try {
      await navigator.clipboard.writeText(buildSummary(inv));
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const setStatus = (id: string, status: InvoiceStatus) =>
    setHistory((h) => h.map((x) => (x.id === id ? { ...x, status } : x)));

  const deleteSaved = (id: string) => setHistory((h) => h.filter((x) => x.id !== id));

  const loadSaved = (entry: SavedInvoice) => {
    setInv({ ...entry.data, items: entry.data.items.map((it) => ({ ...it })) });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Header */}
      <header className="no-print">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Invoice<span className="text-indigo-600">Forge</span>
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
              Create a professional invoice in seconds — add line items, set tax &amp;
              discounts, pick your currency, then print it or save it as a PDF. Track
              what&apos;s paid and what&apos;s still owed. Free, no sign-up, and nothing
              is uploaded: everything stays in your browser.
            </p>
          </div>
          <div className="rounded-xl border border-indigo-100 bg-indigo-50 px-4 py-3 text-xs leading-relaxed text-indigo-900">
            <span className="font-bold">100% private.</span> Your invoices never leave
            <br />
            this device — saved in your browser only.
          </div>
        </div>

        {/* Stats */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "Invoices saved", value: String(stats.count) },
            {
              label: "Total invoiced",
              value: history.length ? formatMoney(stats.invoiced, inv.currency) : "—",
            },
            {
              label: "Paid",
              value: history.length ? formatMoney(stats.paid, inv.currency) : "—",
              tone: "text-emerald-600",
            },
            {
              label: "Outstanding",
              value: history.length ? formatMoney(stats.outstanding, inv.currency) : "—",
              tone: "text-amber-600",
            },
          ].map((s) => (
            <div
              key={s.label}
              className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {s.label}
              </p>
              <p className={`mt-1 text-xl font-extrabold ${s.tone ?? "text-slate-900"}`}>
                {s.value}
              </p>
            </div>
          ))}
        </div>
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        {/* Editor */}
        <div className="no-print space-y-5">
          <Section title="Your details" hint="Who is sending this invoice?">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={labelCls} htmlFor="fromName">Your name / business</label>
                <input
                  id="fromName"
                  className={inputCls}
                  placeholder="e.g. Dilawar Ayaz — Web Development"
                  value={inv.fromName}
                  onChange={(e) => set("fromName", e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls} htmlFor="fromEmail">Your email</label>
                <input
                  id="fromEmail"
                  type="email"
                  className={inputCls}
                  placeholder="you@example.com"
                  value={inv.fromEmail}
                  onChange={(e) => set("fromEmail", e.target.value)}
                />
              </div>
            </div>
            <div>
              <label className={labelCls} htmlFor="fromAddress">Your address</label>
              <textarea
                id="fromAddress"
                rows={2}
                className={inputCls}
                placeholder="Street, city, country"
                value={inv.fromAddress}
                onChange={(e) => set("fromAddress", e.target.value)}
              />
            </div>
          </Section>

          <Section title="Bill to" hint="Your client's details.">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={labelCls} htmlFor="clientName">Client name / company</label>
                <input
                  id="clientName"
                  className={inputCls}
                  placeholder="e.g. Acme Corp"
                  value={inv.clientName}
                  onChange={(e) => set("clientName", e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls} htmlFor="clientEmail">Client email</label>
                <input
                  id="clientEmail"
                  type="email"
                  className={inputCls}
                  placeholder="client@company.com"
                  value={inv.clientEmail}
                  onChange={(e) => set("clientEmail", e.target.value)}
                />
              </div>
            </div>
            <div>
              <label className={labelCls} htmlFor="clientAddress">Client address</label>
              <textarea
                id="clientAddress"
                rows={2}
                className={inputCls}
                placeholder="Street, city, country"
                value={inv.clientAddress}
                onChange={(e) => set("clientAddress", e.target.value)}
              />
            </div>
          </Section>

          <Section title="Invoice details">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className={labelCls} htmlFor="invNo">Invoice #</label>
                <input
                  id="invNo"
                  className={inputCls}
                  value={inv.invoiceNumber}
                  onChange={(e) => set("invoiceNumber", e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls} htmlFor="issueDate">Issue date</label>
                <input
                  id="issueDate"
                  type="date"
                  className={inputCls}
                  value={inv.issueDate}
                  onChange={(e) => {
                    const v = e.target.value;
                    set("issueDate", v);
                    if (v) set("dueDate", addDaysISO(v, 14));
                  }}
                />
              </div>
              <div>
                <label className={labelCls} htmlFor="dueDate">Due date</label>
                <input
                  id="dueDate"
                  type="date"
                  className={inputCls}
                  value={inv.dueDate}
                  onChange={(e) => set("dueDate", e.target.value)}
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className={labelCls} htmlFor="currency">Currency</label>
                <select
                  id="currency"
                  className={inputCls}
                  value={inv.currency}
                  onChange={(e) => set("currency", e.target.value as InvoiceData["currency"])}
                >
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls} htmlFor="taxRate">Tax / VAT (%)</label>
                <input
                  id="taxRate"
                  type="number"
                  min={0}
                  max={100}
                  step="0.1"
                  className={inputCls}
                  value={inv.taxRate}
                  onChange={(e) => set("taxRate", Number(e.target.value))}
                />
              </div>
              <div>
                <label className={labelCls} htmlFor="discountRate">Discount (%)</label>
                <input
                  id="discountRate"
                  type="number"
                  min={0}
                  max={100}
                  step="0.1"
                  className={inputCls}
                  value={inv.discountRate}
                  onChange={(e) => set("discountRate", Number(e.target.value))}
                />
              </div>
            </div>
            <div>
              <label className={labelCls} htmlFor="paymentTerms">Payment terms</label>
              <input
                id="paymentTerms"
                className={inputCls}
                placeholder="e.g. Payment due within 14 days"
                value={inv.paymentTerms}
                onChange={(e) => set("paymentTerms", e.target.value)}
              />
            </div>
          </Section>

          <Section
            title="Line items"
            hint="What are you charging for? Amounts update live in the preview."
          >
            <div className="space-y-3">
              {inv.items.map((it, i) => (
                <div
                  key={it.id}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500">ITEM {i + 1}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setInv((prev) =>
                          prev
                            ? {
                                ...prev,
                                items:
                                  prev.items.length > 1
                                    ? prev.items.filter((x) => x.id !== it.id)
                                    : prev.items,
                              }
                            : prev
                        )
                      }
                      disabled={inv.items.length <= 1}
                      className="text-xs font-semibold text-rose-600 hover:text-rose-800 disabled:opacity-30"
                    >
                      Remove
                    </button>
                  </div>
                  <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_72px_110px]">
                    <input
                      className={inputCls}
                      placeholder="Description — e.g. Landing page design"
                      value={it.description}
                      onChange={(e) => setItem(it.id, { description: e.target.value })}
                    />
                    <input
                      type="number"
                      min={0}
                      step="0.5"
                      aria-label="Quantity"
                      title="Quantity"
                      className={inputCls}
                      value={it.qty}
                      onChange={(e) => setItem(it.id, { qty: Number(e.target.value) })}
                    />
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      aria-label="Rate"
                      title="Rate"
                      className={inputCls}
                      value={it.rate}
                      onChange={(e) => setItem(it.id, { rate: Number(e.target.value) })}
                    />
                  </div>
                  <p className="mt-1.5 text-right text-xs font-semibold text-slate-600">
                    Amount: {formatMoney(it.qty * it.rate, inv.currency)}
                  </p>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setInv((prev) => (prev ? { ...prev, items: [...prev.items, emptyItem()] } : prev))}
              className="w-full rounded-lg border-2 border-dashed border-indigo-300 bg-indigo-50 px-3 py-2.5 text-sm font-bold text-indigo-700 hover:bg-indigo-100"
            >
              + Add line item
            </button>
          </Section>

          <Section title="Notes & payment details">
            <div>
              <label className={labelCls} htmlFor="notes">Notes for the client</label>
              <textarea
                id="notes"
                rows={2}
                className={inputCls}
                value={inv.notes}
                onChange={(e) => set("notes", e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="paymentDetails">
                How to pay (bank, Easypaisa, PayPal…)
              </label>
              <textarea
                id="paymentDetails"
                rows={2}
                className={inputCls}
                placeholder="e.g. Bank: Meezan Bank — IBAN PK00… · Easypaisa: 03xx-xxxxxxx"
                value={inv.paymentDetails}
                onChange={(e) => set("paymentDetails", e.target.value)}
              />
            </div>
          </Section>

          {/* Actions */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
              >
                ⬇ Download / Print PDF
              </button>
              <button
                type="button"
                onClick={() => saveInvoice("Unpaid")}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50"
              >
                Save as Unpaid
              </button>
              <button
                type="button"
                onClick={() => saveInvoice("Paid")}
                className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-700 hover:bg-emerald-100"
              >
                Save as Paid
              </button>
              <button
                type="button"
                onClick={copySummary}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50"
              >
                {copied ? "Copied! ✓" : "Copy summary"}
              </button>
              <button
                type="button"
                onClick={newInvoice}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50"
              >
                New invoice
              </button>
            </div>
            {savedMsg && <p className="mt-3 text-sm font-semibold text-emerald-700">{savedMsg}</p>}
            <p className="mt-3 text-xs leading-relaxed text-slate-500">
              Tip: “Download / Print PDF” opens your browser&apos;s print dialog — choose
              “Save as PDF” to download a clean PDF of the invoice. Your draft is
              auto-saved in this browser, so you can close the tab and come back.
            </p>
          </div>
        </div>

        {/* Live preview */}
        <div className="lg:sticky lg:top-6 lg:self-start">
          <p className="no-print mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
            Live preview — updates as you type
          </p>
          <div
            id="invoice-preview"
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg"
          >
            {/* Preview header */}
            <div className="bg-indigo-600 px-6 py-5 text-white sm:px-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-2xl font-extrabold tracking-tight">INVOICE</p>
                  <p className="mt-1 text-sm text-indigo-100">#{inv.invoiceNumber}</p>
                </div>
                <div className="text-right text-sm">
                  <p className="font-bold">{inv.fromName || "Your Business"}</p>
                  {inv.fromEmail && <p className="text-indigo-100">{inv.fromEmail}</p>}
                  {inv.fromAddress && (
                    <p className="mt-1 max-w-[220px] whitespace-pre-line text-xs leading-relaxed text-indigo-100">
                      {inv.fromAddress}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="px-6 py-6 sm:px-8">
              <div className="flex flex-wrap justify-between gap-4 text-sm">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                    Bill to
                  </p>
                  <p className="mt-1 font-bold text-slate-900">
                    {inv.clientName || "Client name"}
                  </p>
                  {inv.clientEmail && <p className="text-slate-600">{inv.clientEmail}</p>}
                  {inv.clientAddress && (
                    <p className="max-w-[260px] whitespace-pre-line text-slate-600">
                      {inv.clientAddress}
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                    Issued
                  </p>
                  <p className="mt-1 font-semibold text-slate-900">{formatDate(inv.issueDate)}</p>
                  <p className="mt-2 text-xs font-bold uppercase tracking-wide text-slate-400">
                    Due date
                  </p>
                  <p className="mt-1 font-semibold text-slate-900">{formatDate(inv.dueDate)}</p>
                  <span
                    className={`mt-2 inline-block rounded-full px-2.5 py-1 text-xs font-bold ${
                      dueIn < 0
                        ? "bg-rose-100 text-rose-700"
                        : dueIn <= 3
                          ? "bg-amber-100 text-amber-700"
                          : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {dueLabel}
                  </span>
                </div>
              </div>

              {/* Items table */}
              <table className="mt-6 w-full text-sm">
                <thead>
                  <tr className="border-b-2 border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
                    <th className="py-2 pr-2 font-bold">Description</th>
                    <th className="w-14 py-2 text-right font-bold">Qty</th>
                    <th className="w-24 py-2 text-right font-bold">Rate</th>
                    <th className="w-28 py-2 text-right font-bold">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {inv.items.map((it) => (
                    <tr key={it.id} className="border-b border-slate-100">
                      <td className="py-2.5 pr-2 text-slate-800">
                        {it.description || <span className="italic text-slate-400">—</span>}
                      </td>
                      <td className="py-2.5 text-right text-slate-600">{it.qty}</td>
                      <td className="py-2.5 text-right text-slate-600">
                        {formatMoney(it.rate, inv.currency)}
                      </td>
                      <td className="py-2.5 text-right font-semibold text-slate-900">
                        {formatMoney(it.qty * it.rate, inv.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Totals */}
              <div className="ml-auto mt-4 w-full max-w-[280px] space-y-1.5 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-semibold">{formatMoney(totals.subtotal, inv.currency)}</span>
                </div>
                {totals.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount ({inv.discountRate}%)</span>
                    <span className="font-semibold">
                      −{formatMoney(totals.discountAmount, inv.currency)}
                    </span>
                  </div>
                )}
                {totals.taxAmount > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>Tax / VAT ({inv.taxRate}%)</span>
                    <span className="font-semibold">{formatMoney(totals.taxAmount, inv.currency)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t-2 border-slate-900 pt-2 text-base font-extrabold text-slate-900">
                  <span>Total due</span>
                  <span>{formatMoney(totals.total, inv.currency)}</span>
                </div>
              </div>

              {inv.paymentTerms && (
                <p className="mt-6 text-xs text-slate-500">
                  <span className="font-bold text-slate-700">Payment terms: </span>
                  {inv.paymentTerms}
                </p>
              )}
              {inv.paymentDetails && (
                <p className="mt-2 whitespace-pre-line text-xs text-slate-500">
                  <span className="font-bold text-slate-700">How to pay: </span>
                  {inv.paymentDetails}
                </p>
              )}
              {inv.notes && (
                <p className="mt-4 border-t border-slate-100 pt-4 text-sm italic text-slate-600">
                  {inv.notes}
                </p>
              )}
            </div>
          </div>
          <p className="no-print mt-3 text-center text-xs text-slate-400">
            Made with InvoiceForge — free invoice generator
          </p>
        </div>
      </div>

      {/* History */}
      <section className="no-print mt-10">
        <h2 className="text-xl font-extrabold text-slate-900">Your invoices</h2>
        <p className="mt-1 text-sm text-slate-500">
          Saved invoices live in this browser. Mark them paid when the money arrives.
        </p>
        {history.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
            No invoices saved yet. Fill in the form above and click “Save as Unpaid” or
            “Save as Paid”.
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-4 py-3 font-bold">Invoice</th>
                  <th className="px-4 py-3 font-bold">Client</th>
                  <th className="px-4 py-3 font-bold">Due</th>
                  <th className="px-4 py-3 text-right font-bold">Total</th>
                  <th className="px-4 py-3 font-bold">Status</th>
                  <th className="px-4 py-3 text-right font-bold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {history.map((h) => (
                  <tr key={h.id} className="border-b border-slate-100 last:border-0">
                    <td className="px-4 py-3 font-bold text-slate-900">{h.data.invoiceNumber}</td>
                    <td className="px-4 py-3 text-slate-700">{h.data.clientName || "—"}</td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(h.data.dueDate)}</td>
                    <td className="px-4 py-3 text-right font-bold text-slate-900">
                      {formatMoney(h.total, h.data.currency)}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        aria-label="Invoice status"
                        value={h.status}
                        onChange={(e) => setStatus(h.id, e.target.value as InvoiceStatus)}
                        className={`rounded-full px-2.5 py-1 text-xs font-bold outline-none ${
                          h.status === "Paid"
                            ? "bg-emerald-100 text-emerald-700"
                            : h.status === "Unpaid"
                              ? "bg-amber-100 text-amber-700"
                              : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        <option value="Draft">Draft</option>
                        <option value="Unpaid">Unpaid</option>
                        <option value="Paid">Paid</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => loadSaved(h)}
                        className="mr-3 text-xs font-bold text-indigo-600 hover:text-indigo-800"
                      >
                        Load
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteSaved(h.id)}
                        className="text-xs font-bold text-rose-600 hover:text-rose-800"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <footer className="no-print mt-12 border-t border-slate-200 pt-6 pb-4 text-center text-xs leading-relaxed text-slate-400">
        InvoiceForge — built with Next.js 14, React, TypeScript &amp; Tailwind CSS.
        <br />
        Free forever, no sign-up, no uploads. Your data stays in your browser.
      </footer>
    </main>
  );
}
