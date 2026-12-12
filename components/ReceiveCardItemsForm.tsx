"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { apiRequest, errorMessage } from "@/lib/client-api";
import { cardLineRemaining, openCardLines, openCardPurchases } from "@/lib/card-receipt-open";
import { formatQty, todayIso } from "@/lib/money";
import type { CardPurchase } from "@/lib/types";

export function ReceiveCardItemsForm({
  projectId,
  cardPurchases,
}: {
  projectId: string;
  cardPurchases: CardPurchase[];
}) {
  const router = useRouter();
  const open = openCardPurchases(cardPurchases);
  const [cardChoice, setCardChoice] = useState("");
  const [lineChoice, setLineChoice] = useState("");
  const [quantity, setQuantity] = useState("");
  const [receivedAt, setReceivedAt] = useState(todayIso());
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const card = open.find((c) => c.id === cardChoice) ?? open[0];
  const lines = card ? openCardLines(card) : [];
  const line = lines.find((l) => l.id === lineChoice) ?? lines[0];
  const remaining = card && line ? cardLineRemaining(card, line) : 0;
  const qtyValue = quantity === "" ? String(remaining) : quantity;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!card || !line) return;
    setBusy(true);
    setError(null);
    try {
      await apiRequest("POST", `/api/projects/${projectId}/card-purchases/${card.id}/receipts`, {
        cardId: card.id,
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

  function cardLabel(c: CardPurchase) {
    const desc = c.description.trim();
    return desc ? `${desc} · ${c.vendor}` : c.vendor;
  }

  return (
    <form className="card form-card" onSubmit={onSubmit}>
      <h2>Receive card items</h2>
      {open.length === 0 ? (
        <p className="muted">Nothing to receive. Every line on every card purchase is fully received.</p>
      ) : (
        <>
          <label>
            Card purchase
            <select
              value={card?.id ?? ""}
              onChange={(e) => {
                setCardChoice(e.target.value);
                setLineChoice("");
                setQuantity("");
              }}
            >
              {open.map((c) => (
                <option key={c.id} value={c.id}>
                  {cardLabel(c)}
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
                  {l.description} ({formatQty(cardLineRemaining(card!, l))} left)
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