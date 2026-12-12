"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest, errorMessage } from "@/lib/client-api";
import { formatDate, formatMoney } from "@/lib/money";
import type { CardPurchase } from "@/lib/types";

export function CardPurchaseList({ projectId, purchases }: { projectId: string; purchases: CardPurchase[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);

  async function remove(id: string) {
    if (!window.confirm("Delete this card purchase?")) return;
    setBusyId(id);
    try {
      await apiRequest("DELETE", `/api/projects/${projectId}/card-purchases/${id}`);
      router.refresh();
    } catch (e) {
      window.alert(errorMessage(e));
    } finally {
      setBusyId(null);
    }
  }

  if (purchases.length === 0) return <p className="empty">No card purchases yet.</p>;

  return (
    <div className="card table-card">
      <table className="data-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Description</th>
            <th>Vendor</th>
            <th className="num">Amount</th>
            <th aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {purchases.map((p) => (
            <tr key={p.id}>
              <td>{formatDate(p.purchasedAt)}</td>
              <td>{p.description}</td>
              <td>{p.vendor || "-"}</td>
              <td className="num">{formatMoney(p.amount)}</td>
              <td className="num">
                <button type="button" className="button danger small" disabled={busyId === p.id} onClick={() => remove(p.id)}>
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
