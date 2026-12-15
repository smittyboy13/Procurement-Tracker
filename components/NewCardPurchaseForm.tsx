"use client";

import { useRouter } from "next/navigation";
import { type ChangeEvent, type FormEvent, useState } from "react";
import { apiRequest, errorMessage } from "@/lib/client-api";
import { CARD_ATTACHMENT_MAX_BYTES } from "@/lib/card-attachment";
import { formatMoney, round2, todayIso } from "@/lib/money";

type DraftLine = { key: number; description: string; quantity: string; unitPrice: string };

let nextKey = 1;
const blankLine = (): DraftLine => ({ key: nextKey++, description: "", quantity: "1", unitPrice: "" });

export function NewCardPurchaseForm({ projectId }: { projectId: string }) {
  const router = useRouter();
  const [description, setDescription] = useState("");
  const [vendor, setVendor] = useState("");
  const [purchasedAt, setPurchasedAt] = useState(todayIso());
  const [tax, setTax] = useState("");
  const [shipping, setShipping] = useState("");
  const [attachment, setAttachment] = useState<File | null>(null);
  const [lines, setLines] = useState<DraftLine[]>(() => [blankLine()]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const subtotal = round2(lines.reduce((s, l) => s + (Number(l.quantity) || 0) * (Number(l.unitPrice) || 0), 0));
  const total = round2(subtotal + (Number(tax) || 0) + (Number(shipping) || 0));

  function updateLine(key: number, patch: Partial<DraftLine>) {
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  }

  function onAttachment(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      setAttachment(null);
      return;
    }
    if (file.size > CARD_ATTACHMENT_MAX_BYTES) {
      setError("Attachment must be 10 MB or smaller");
      setAttachment(null);
      return;
    }
    setError(null);
    setAttachment(file);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const payload = {
      description,
      vendor,
      purchasedAt,
      tax: Number(tax) || 0,
      shipping: Number(shipping) || 0,
      lines: lines.map((l) => ({
        description: l.description,
        quantity: Number(l.quantity),
        unitPrice: Number(l.unitPrice) || 0,
      })),
    };
    try {
      if (attachment) {
        const body = new FormData();
        body.append("payload", JSON.stringify(payload));
        body.append("attachment", attachment);
        const response = await fetch(`/api/projects/${projectId}/card-purchases`, { method: "POST", body });
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        if (!response.ok) throw new Error(data.error ?? `Request failed (${response.status})`);
      } else {
        await apiRequest("POST", `/api/projects/${projectId}/card-purchases`, payload);
      }
      setDescription("");
      setVendor("");
      setTax("");
      setShipping("");
      setAttachment(null);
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
      <h2>Card purchase</h2>
      <p className="muted small-text">
        Items bought on a card (no PO). Add line quantities; receive them when the goods arrive.
      </p>
      <label>
        Purchase label
        <input value={description} onChange={(e) => setDescription(e.target.value)} required />
      </label>
      <div className="grid-2">
        <label>
          Vendor
          <input value={vendor} onChange={(e) => setVendor(e.target.value)} />
        </label>
        <label>
          Charge date
          <input type="date" value={purchasedAt} onChange={(e) => setPurchasedAt(e.target.value)} required />
        </label>
      </div>

      <fieldset className="lines">
        <legend>Line items</legend>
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
            {lines.length > 1 ? (
              <button
                type="button"
                className="button secondary small"
                onClick={() => setLines((p) => p.filter((l) => l.key !== line.key))}
              >
                Remove
              </button>
            ) : null}
          </div>
        ))}
        <button type="button" className="button secondary small" onClick={() => setLines((p) => [...p, blankLine()])}>
          Add line
        </button>
      </fieldset>

      <div className="grid-2">
        <label>
          Tax ($)
          <input type="number" min="0" step="0.01" value={tax} onChange={(e) => setTax(e.target.value)} placeholder="0.00" />
        </label>
        <label>
          Shipping ($)
          <input
            type="number"
            min="0"
            step="0.01"
            value={shipping}
            onChange={(e) => setShipping(e.target.value)}
            placeholder="0.00"
          />
        </label>
      </div>

      <label>
        Attachment
        <input type="file" accept="image/*,application/pdf,.pdf" onChange={onAttachment} />
        <span className="muted small-text">
          {attachment ? attachment.name : "Optional receipt image or PDF (max 10 MB)"}
        </span>
      </label>

      <p className="preview" aria-live="polite">
        Total: <strong>{formatMoney(total)}</strong>
        <span className="muted"> (subtotal {formatMoney(subtotal)})</span>
      </p>

      {error ? <p className="error">{error}</p> : null}
      <div className="form-actions">
        <button type="submit" className="button" disabled={busy}>
          {busy ? "Adding..." : "Add card purchase"}
        </button>
      </div>
    </form>
  );
}