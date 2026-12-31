"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest, errorMessage } from "@/lib/client-api";
import { formatDate, formatHours, formatMoney } from "@/lib/money";
import type { LaborEntry } from "@/lib/types";

export function LaborEntryList({ projectId, entries }: { projectId: string; entries: LaborEntry[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);

  async function remove(id: string) {
    if (!window.confirm("Delete this labor entry?")) return;
    setBusyId(id);
    try {
      await apiRequest("DELETE", `/api/projects/${projectId}/labor/${id}`);
      router.refresh();
    } catch (e) {
      window.alert(errorMessage(e));
    } finally {
      setBusyId(null);
    }
  }

  if (entries.length === 0) return <p className="empty">No labor logged yet.</p>;

  const totalHours = entries.reduce((s, e) => s + e.hours, 0);
  const totalAmount = entries.reduce((s, e) => s + e.amount, 0);

  return (
    <div className="card table-card">
      <table className="data-table labor-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Worker</th>
            <th>Code</th>
            <th>Description</th>
            <th className="num">Hours</th>
            <th className="num">Rate</th>
            <th className="num">Total</th>
            <th aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {entries.map((e) => (
            <tr key={e.id}>
              <td>{formatDate(e.workedOn)}</td>
              <td>{e.worker || "-"}</td>
              <td className="labor-entry-code">{e.laborCode || "—"}</td>
              <td>{e.description || "-"}</td>
              <td className="num">{formatHours(e.hours)}</td>
              <td className="num">{formatMoney(e.hourlyRate)}/h</td>
              <td className="num">{formatMoney(e.amount)}</td>
              <td className="num">
                <button type="button" className="button danger small" disabled={busyId === e.id} onClick={() => remove(e.id)}>
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={4}>Total</td>
            <td className="num">{formatHours(totalHours)}</td>
            <td />
            <td className="num">{formatMoney(totalAmount)}</td>
            <td />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
