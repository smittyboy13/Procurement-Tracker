"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest, errorMessage } from "@/lib/client-api";
import { cardPurchaseStatus, cardLineStatus } from "@/lib/card-receipt-open";
import { cardReceivedValue, cardSubtotal, cardTotal, receivedQtyForCardLine } from "@/lib/card-math";
import { formatDate, formatMoney, formatQty } from "@/lib/money";
import { type CardSortKey, sortCardPurchases } from "@/lib/sort-reports";
import type { CardPurchase } from "@/lib/types";
import { ReportSortSelect } from "./ReportSortSelect";

const STATUS_LABEL = { placed: "Placed", partial: "Partial", received: "Received" } as const;

const CARD_SORT_OPTIONS: { value: CardSortKey; label: string }[] = [
  { value: "date-desc", label: "Date (newest)" },
  { value: "date-asc", label: "Date (oldest)" },
  { value: "description", label: "Label (A–Z)" },
  { value: "vendor", label: "Vendor (A–Z)" },
  { value: "amount-desc", label: "Total (high to low)" },
  { value: "amount-asc", label: "Total (low to high)" },
];

export function CardPurchaseList({ projectId, purchases }: { projectId: string; purchases: CardPurchase[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<CardSortKey>("date-desc");

  const sortBar = (
    <ReportSortSelect id="card-sort" value={sortKey} options={CARD_SORT_OPTIONS} onChange={(v) => setSortKey(v as CardSortKey)} />
  );

  async function removeCard(id: string) {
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

  async function undoReceipt(cardId: string, receiptId: string) {
    setBusyId(receiptId);
    try {
      await apiRequest("DELETE", `/api/projects/${projectId}/card-purchases/${cardId}/receipts/${receiptId}`);
      router.refresh();
    } catch (e) {
      window.alert(errorMessage(e));
    } finally {
      setBusyId(null);
    }
  }

  if (purchases.length === 0) {
    return (
      <div className="card-list">
        {sortBar}
        <p className="empty">No card purchases yet.</p>
      </div>
    );
  }

  const sorted = sortCardPurchases(purchases, sortKey);

  return (
    <div className="card-list">
      {sortBar}
      {sorted.map((card) => {
        const status = cardPurchaseStatus(card);
        const lineById = new Map(card.lines.map((l) => [l.id, l]));
        return (
          <article key={card.id} className={`card po-card po-card--${status}`}>
            <header className="card-head">
              <div>
                <h3>
                  {card.description} <span className="muted">&middot; {card.vendor || "—"}</span>
                </h3>
                <p className="muted small-text">Charged {formatDate(card.purchasedAt)}</p>
                {card.attachment ? (
                  <p className="small-text">
                    <a
                      className="link-button"
                      href={`/api/projects/${projectId}/card-purchases/${card.id}/attachment`}
                      download={card.attachment.fileName}
                    >
                      {card.attachment.fileName}
                    </a>
                  </p>
                ) : null}
              </div>
              <div className="head-actions">
                <span className={`badge ${status}`}>{STATUS_LABEL[status]}</span>
                <button
                  type="button"
                  className="button danger small"
                  disabled={busyId === card.id}
                  onClick={() => removeCard(card.id)}
                >
                  Delete
                </button>
              </div>
            </header>

            <table className="po-lines-table">
              <colgroup>
                <col className="col-desc" />
                <col className="col-qty" />
                <col className="col-recv" />
                <col className="col-price" />
                <col className="col-total" />
              </colgroup>
              <thead>
                <tr>
                  <th>Item</th>
                  <th className="num">Ordered</th>
                  <th className="num">Received</th>
                  <th className="num">Unit</th>
                  <th className="num">Line total</th>
                </tr>
              </thead>
              <tbody>
                {card.lines.map((line) => {
                  const ls = cardLineStatus(card, line);
                  return (
                    <tr key={line.id} className={`line-${ls}`}>
                      <td>{line.description}</td>
                      <td className="num">{formatQty(line.quantity)}</td>
                      <td className="num">{formatQty(receivedQtyForCardLine(card, line.id))}</td>
                      <td className="num">{formatMoney(line.unitPrice)}</td>
                      <td className="num">{formatMoney(line.quantity * line.unitPrice)}</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={4}>Subtotal</td>
                  <td className="num">{formatMoney(cardSubtotal(card))}</td>
                </tr>
                <tr>
                  <td colSpan={4}>Tax</td>
                  <td className="num">{formatMoney(card.tax)}</td>
                </tr>
                <tr>
                  <td colSpan={4}>Shipping</td>
                  <td className="num">{formatMoney(card.shipping)}</td>
                </tr>
                <tr className="total-row">
                  <td colSpan={4}>Total</td>
                  <td className="num">{formatMoney(cardTotal(card))}</td>
                </tr>
                <tr>
                  <td colSpan={4}>Received value</td>
                  <td className="num">{formatMoney(cardReceivedValue(card))}</td>
                </tr>
              </tfoot>
            </table>

            {card.receipts.length > 0 ? (
              <ul className="receipt-list" aria-label="Card receipts">
                {card.receipts.map((r) => (
                  <li key={r.id}>
                    <span>
                      {formatQty(r.quantity)} &times; {lineById.get(r.lineId)?.description ?? "item"}
                      <span className="muted"> &middot; {formatDate(r.receivedAt)}</span>
                      {r.note ? <span className="muted"> &middot; {r.note}</span> : null}
                    </span>
                    <button
                      type="button"
                      className="link-button"
                      disabled={busyId === r.id}
                      onClick={() => undoReceipt(card.id, r.id)}
                    >
                      Undo
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </article>
        );
      })}
    </div>
  );
}