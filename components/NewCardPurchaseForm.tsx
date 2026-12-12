"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { apiRequest, errorMessage } from "@/lib/client-api";
import { formatMoney, round2, todayIso } from "@/lib/money";

type DraftLine = { key: number; description: string; quantity: string; unitPrice: string };

let nextKey = 1;
const blankLine = (): DraftLine => ({ key: nextKey++, description: "", quantity: "1", unitPrice: "" });

export function NewCardPurchaseForm({ projectId }: { projectId: string }) {
  const router = useRouter();
  const [description, setDescription] = useState("");
  const [vendor, setVendor] = useState("");
  const [purchasedAt, setPurchasedAt] = useState(todayIso());
  const [lines, setLines] = useState<DraftLine[]>(() => [blankLine()]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const total = round2(lines.reduce((s, l) => s + (Number(l.quantity) || 0) * (Number(l.unitPrice) || 0), 0));

  function updateLine(key: number, patch: Partial<DraftLine>) {
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await apiRequest("POST", `/api/projects/${projectId}/card-purchases`, {
        description,
        vendor,
        purchasedAt,
        lines: lines.map((l) => ({
          description: l.description,
          quantity: Number(l.quantity),
          unitPrice: Number(l.unitPrice) || 0,
        })),
      });
      setDescription("");
      setVendor("");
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
              <button type="button" className="button secondary small" onClick={() => setLines((p) => p.filter((l) => l.key !== line.key))}>
                Remove
              </button>
            ) : null}
          </div>
        ))}
        <button type="button" className="button secondary small" onClick={() => setLines((p) => [...p, blankLine()])}>
          Add line
        </button>
      </fieldset>

      <p className="preview" aria-live="polite">
        Total: <strong>{formatMoney(total)}</strong>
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