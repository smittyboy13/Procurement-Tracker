"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { apiRequest, errorMessage } from "@/lib/client-api";
import { todayIso } from "@/lib/money";

export function NewCardPurchaseForm({ projectId }: { projectId: string }) {
  const router = useRouter();
  const [description, setDescription] = useState("");
  const [vendor, setVendor] = useState("");
  const [amount, setAmount] = useState("");
  const [purchasedAt, setPurchasedAt] = useState(todayIso());
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await apiRequest("POST", `/api/projects/${projectId}/card-purchases`, {
        description,
        vendor,
        amount: Number(amount),
        purchasedAt,
      });
      setDescription("");
      setVendor("");
      setAmount("");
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
      <p className="muted small-text">Items bought on a card (no PO). Counted as placed and received.</p>
      <label>
        Description
        <input value={description} onChange={(e) => setDescription(e.target.value)} required />
      </label>
      <div className="grid-3">
        <label>
          Vendor
          <input value={vendor} onChange={(e) => setVendor(e.target.value)} />
        </label>
        <label>
          Amount ($)
          <input type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required />
        </label>
        <label>
          Date
          <input type="date" value={purchasedAt} onChange={(e) => setPurchasedAt(e.target.value)} required />
        </label>
      </div>
      {error ? <p className="error">{error}</p> : null}
      <div className="form-actions">
        <button type="submit" className="button" disabled={busy}>
          {busy ? "Adding..." : "Add card purchase"}
        </button>
      </div>
    </form>
  );
}
