"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { apiRequest, errorMessage } from "@/lib/client-api";
import { formatQty, todayIso } from "@/lib/money";
import { poDisplayLabel } from "@/lib/po-label";
import { lineRemaining, openLines, openPurchaseOrders } from "@/lib/receipt-open";
import type { PurchaseOrder } from "@/lib/types";

export function ReceiveItemsForm({ projectId, purchaseOrders }: { projectId: string; purchaseOrders: PurchaseOrder[] }) {
  const router = useRouter();
  const open = openPurchaseOrders(purchaseOrders);
  const [poChoice, setPoChoice] = useState("");
  const [lineChoice, setLineChoice] = useState("");
  const [quantity, setQuantity] = useState("");
  const [receivedAt, setReceivedAt] = useState(todayIso());
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const po = open.find((p) => p.id === poChoice) ?? open[0];
  const lines = po ? openLines(po) : [];
  const line = lines.find((l) => l.id === lineChoice) ?? lines[0];
  const remaining = po && line ? lineRemaining(po, line) : 0;
  const qtyValue = quantity === "" ? String(remaining) : quantity;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!po || !line) return;
    setBusy(true);
    setError(null);
    try {
      await apiRequest("POST", `/api/projects/${projectId}/receipts`, {
        poId: po.id,
        lineId: line.id,
        quantity: Number(qtyValue),
        receivedAt,
        note,
      });
      setQuantity("");
      setNote("");
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card form-card" onSubmit={onSubmit}>
      <h2>Receive items</h2>
      {open.length === 0 ? (
        <p className="muted">Nothing to receive. Every line on every purchase order is fully received.</p>
      ) : (
        <>
          <label>
            Purchase order
            <select
              value={po?.id ?? ""}
              onChange={(e) => {
                setPoChoice(e.target.value);
                setLineChoice("");
                setQuantity("");
              }}
            >
              {open.map((p) => (
                <option key={p.id} value={p.id}>
                  {poDisplayLabel(p)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Line
            <select
              value={line?.id ?? ""}
              onChange={(e) => {
                setLineChoice(e.target.value);
                setQuantity("");
              }}
            >
              {lines.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.description} ({formatQty(lineRemaining(po!, l))} left)
                </option>
              ))}
            </select>
          </label>
          <div className="grid-2">
            <label>
              Quantity received
              <input
                type="number"
                min="0"
                max={remaining}
                step="any"
                value={qtyValue}
                onChange={(e) => setQuantity(e.target.value)}
                required
              />
            </label>
            <label>
              Date
              <input type="date" value={receivedAt} onChange={(e) => setReceivedAt(e.target.value)} required />
            </label>
          </div>
          <label>
            Note
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional" />
          </label>
          {error ? <p className="error">{error}</p> : null}
          <div className="form-actions">
            <button type="submit" className="button" disabled={busy}>
              {busy ? "Saving..." : "Record receipt"}
            </button>
          </div>
        </>
      )}
    </form>
  );
}
