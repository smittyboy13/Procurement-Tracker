"use client";

import { useRouter } from "next/navigation";
import { type ChangeEvent, type FormEvent, useState } from "react";
import { apiRequest, errorMessage } from "@/lib/client-api";
import { formatMoney, round2, todayIso } from "@/lib/money";

type DraftLine = { key: number; description: string; quantity: string; unitPrice: string };

let nextKey = 1;
const blankLine = (): DraftLine => ({ key: nextKey++, description: "", quantity: "1", unitPrice: "" });

type Parsed = {
  poNumber?: string;
  vendor?: string;
  orderedAt?: string;
  tax?: number;
  shipping?: number;
  lines?: { description: string; quantity: number; unitPrice: number }[];
};

export function NewPoForm({ projectId }: { projectId: string }) {
  const router = useRouter();
  const [poNumber, setPoNumber] = useState("");
  const [description, setDescription] = useState("");
  const [vendor, setVendor] = useState("");
  const [orderedAt, setOrderedAt] = useState(todayIso());
  const [notes, setNotes] = useState("");
  const [tax, setTax] = useState("");
  const [shipping, setShipping] = useState("");
  const [lines, setLines] = useState<DraftLine[]>(() => [blankLine()]);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [parsing, setParsing] = useState(false);

  const subtotal = round2(lines.reduce((s, l) => s + (Number(l.quantity) || 0) * (Number(l.unitPrice) || 0), 0));
  const total = round2(subtotal + (Number(tax) || 0) + (Number(shipping) || 0));

  function updateLine(key: number, patch: Partial<DraftLine>) {
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  }

  async function onPdf(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setParsing(true);
    setError(null);
    setInfo(null);
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/parse-po", { method: "POST", body });
      const data = (await response.json()) as { error?: string; source?: string; parsed?: Parsed };
      if (!response.ok || !data.parsed) throw new Error(data.error ?? "Could not parse PDF");
      const p = data.parsed;
      if (p.poNumber) setPoNumber(p.poNumber);
      if (p.vendor) setVendor(p.vendor);
      if (p.orderedAt && /^\d{4}-\d{2}-\d{2}$/.test(p.orderedAt)) setOrderedAt(p.orderedAt);
      if (p.tax) setTax(String(p.tax));
      if (p.shipping) setShipping(String(p.shipping));
      if (p.lines?.[0]?.description) {
        setDescription((prev) => prev || p.lines![0].description.slice(0, 300));
      }
      if (p.lines && p.lines.length > 0) {
        setLines(
          p.lines.map((l) => ({
            key: nextKey++,
            description: l.description,
            quantity: String(l.quantity),
            unitPrice: String(l.unitPrice),
          })),
        );
      }
      setInfo(
        `Filled from PDF (${data.source === "openai" ? "OpenAI" : "text matching"}). Review before saving.`,
      );
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setParsing(false);
    }
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      await apiRequest("POST", `/api/projects/${projectId}/purchase-orders`, {
        poNumber,
        description,
        vendor,
        orderedAt,
        notes,
        tax: Number(tax) || 0,
        shipping: Number(shipping) || 0,
        lines: lines.map((l) => ({
          description: l.description,
          quantity: Number(l.quantity),
          unitPrice: Number(l.unitPrice) || 0,
        })),
      });
      setPoNumber("");
      setDescription("");
      setVendor("");
      setNotes("");
      setTax("");
      setShipping("");
      setLines([blankLine()]);
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card form-card" onSubmit={onSubmit}>
      <h2>New purchase order</h2>
      <div className="grid-3">
        <label>
          PO number
          <input value={poNumber} onChange={(e) => setPoNumber(e.target.value)} required />
        </label>
        <label>
          Vendor
          <input value={vendor} onChange={(e) => setVendor(e.target.value)} required />
        </label>
        <label>
          Order date
          <input type="date" value={orderedAt} onChange={(e) => setOrderedAt(e.target.value)} required />
        </label>
      </div>
      <label>
        PO description
        <input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Short label for this order"
          maxLength={300}
        />
        <span className="muted small-text">Shown beside the PO number in the list and when receiving items.</span>
      </label>

      <label className="file-label">
        Attach PDF (optional)
        <input type="file" accept="application/pdf,.pdf" onChange={onPdf} disabled={parsing} />
        <span className="muted small-text">
          {parsing ? "Reading PDF..." : "Fills the form from the PDF. Uses AI parsing when configured in App Secrets."}
        </span>
      </label>

      <fieldset className="lines">
        <legend>Lines</legend>
        {lines.map((line, index) => (
          <div className="line-row" key={line.key}>
            <input
              aria-label={`Line ${index + 1} description`}
              placeholder="Description"
              value={line.description}
              onChange={(e) => updateLine(line.key, { description: e.target.value })}
              required
            />
            <input
              aria-label={`Line ${index + 1} quantity`}
              type="number"
              min="0"
              step="any"
              placeholder="Qty"
              value={line.quantity}
              onChange={(e) => updateLine(line.key, { quantity: e.target.value })}
              required
            />
            <input
              aria-label={`Line ${index + 1} unit price`}
              type="number"
              min="0"
              step="0.01"
              placeholder="Unit $"
              value={line.unitPrice}
              onChange={(e) => updateLine(line.key, { unitPrice: e.target.value })}
              required
            />
            <span className="line-total">
              {formatMoney((Number(line.quantity) || 0) * (Number(line.unitPrice) || 0))}
            </span>
            <button
              type="button"
              className="button secondary small"
              onClick={() => setLines((prev) => prev.filter((l) => l.key !== line.key))}
              disabled={lines.length === 1}
              aria-label={`Remove line ${index + 1}`}
            >
              &times;
            </button>
          </div>
        ))}
        <button type="button" className="button secondary small" onClick={() => setLines((p) => [...p, blankLine()])}>
          + Add line
        </button>
      </fieldset>

      <div className="grid-3">
        <label>
          Tax ($)
          <input type="number" min="0" step="0.01" value={tax} onChange={(e) => setTax(e.target.value)} placeholder="0.00" />
        </label>
        <label>
          Shipping ($)
          <input type="number" min="0" step="0.01" value={shipping} onChange={(e) => setShipping(e.target.value)} placeholder="0.00" />
        </label>
        <div className="preview" aria-live="polite">
          <span className="stat-label">
            Subtotal {formatMoney(subtotal)}
          </span>
          <span className="stat-value">{formatMoney(total)}</span>
        </div>
      </div>

      <label>
        Notes
        <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional" />
      </label>

      {error ? <p className="error">{error}</p> : null}
      {info ? <p className="success">{info}</p> : null}
      <div className="form-actions">
        <button type="submit" className="button" disabled={busy}>
          {busy ? "Saving..." : "Create purchase order"}
        </button>
      </div>
    </form>
  );
}
