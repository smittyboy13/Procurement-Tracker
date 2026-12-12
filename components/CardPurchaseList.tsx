"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest, errorMessage } from "@/lib/client-api";
import { formatDate, formatMoney } from "@/lib/money";
import { type CardSortKey, sortCardPurchases } from "@/lib/sort-reports";
import type { CardPurchase } from "@/lib/types";
import { ReportSortSelect } from "./ReportSortSelect";

const CARD_SORT_OPTIONS: { value: CardSortKey; label: string }[] = [
  { value: "date-desc", label: "Date (newest)" },
  { value: "date-asc", label: "Date (oldest)" },
  { value: "description", label: "Description (A–Z)" },
  { value: "vendor", label: "Vendor (A–Z)" },
  { value: "amount-desc", label: "Amount (high to low)" },
  { value: "amount-asc", label: "Amount (low to high)" },
];

export function CardPurchaseList({ projectId, purchases }: { projectId: string; purchases: CardPurchase[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<CardSortKey>("date-desc");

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

  if (purchases.length === 0) {
    return (
      <>
        <ReportSortSelect
          id="card-sort"
          value={sortKey}
          options={CARD_SORT_OPTIONS}
          onChange={(v) => setSortKey(v as CardSortKey)}
        />
        <p className="empty">No card purchases yet.</p>
      </>
    );
  }

  const sorted = sortCardPurchases(purchases, sortKey);

  return (
    <>
      <ReportSortSelect
        id="card-sort"
        value={sortKey}
        options={CARD_SORT_OPTIONS}
        onChange={(v) => setSortKey(v as CardSortKey)}
      />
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
          {sorted.map((p) => (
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
    </>
  );
}
