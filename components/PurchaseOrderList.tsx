"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest, errorMessage } from "@/lib/client-api";
import { formatDate, formatMoney, formatQty } from "@/lib/money";
import { poDisplayLabel } from "@/lib/po-label";
import { poSubtotal, poTotal, receivedQtyForLine } from "@/lib/po-math";
import { lineStatus, poStatus } from "@/lib/receipt-open";
import { type PoSortKey, sortPurchaseOrders } from "@/lib/sort-reports";
import type { PurchaseOrder } from "@/lib/types";
import { ReportSortSelect } from "./ReportSortSelect";
import { TransactionAttachment } from "./TransactionAttachment";

const STATUS_LABEL = { placed: "Placed", partial: "Partial", received: "Received" } as const;

const PO_SORT_OPTIONS: { value: PoSortKey; label: string }[] = [
  { value: "status", label: "Status (needs action first)" },
  { value: "date-desc", label: "Order date (newest)" },
  { value: "date-asc", label: "Order date (oldest)" },
  { value: "number", label: "PO number (A–Z)" },
  { value: "vendor", label: "Vendor (A–Z)" },
  { value: "total-desc", label: "Total (high to low)" },
  { value: "total-asc", label: "Total (low to high)" },
];

export function PurchaseOrderList({ projectId, purchaseOrders }: { projectId: string; purchaseOrders: PurchaseOrder[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<PoSortKey>("status");

  async function run(id: string, url: string, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusyId(id);
    try {
      await apiRequest("DELETE", url);
      router.refresh();
    } catch (e) {
      window.alert(errorMessage(e));
    } finally {
      setBusyId(null);
    }
  }

  const sorted = sortPurchaseOrders(purchaseOrders, sortKey);

  const sortBar = (
    <ReportSortSelect id="po-sort" value={sortKey} options={PO_SORT_OPTIONS} onChange={(v) => setSortKey(v as PoSortKey)} />
  );

  const legend = (
    <div className="po-legend-panel">
      <h3 className="po-legend-title">PO status key</h3>
      <ul className="po-legend" aria-label="Purchase order status colors">
        <li>
          <span className="po-legend-swatch placed" aria-hidden />
          <strong>Placed</strong> — nothing received yet
        </li>
        <li>
          <span className="po-legend-swatch partial" aria-hidden />
          <strong>Partial</strong> — some items received
        </li>
        <li>
          <span className="po-legend-swatch received" aria-hidden />
          <strong>Received</strong> — fully received
        </li>
      </ul>
    </div>
  );

  if (purchaseOrders.length === 0) {
    return (
      <div className="po-list">
        {sortBar}
        {legend}
        <p className="empty">No purchase orders yet.</p>
      </div>
    );
  }

  return (
    <div className="po-list">
      {sortBar}
      {legend}
      {sorted.map((po) => {
        const status = poStatus(po);
        const lineById = new Map(po.lines.map((l) => [l.id, l]));
        return (
          <article key={po.id} className={`card po-card po-card--${status}`}>
            <header className="card-head">
              <div>
                <h3>
                  {poDisplayLabel(po)}
                  {po.description.trim() ? <span className="muted"> &middot; {po.vendor}</span> : null}
                </h3>
                <p className="muted small-text">Ordered {formatDate(po.orderedAt)}</p>
                <TransactionAttachment
                  projectId={projectId}
                  kind="po"
                  recordId={po.id}
                  attachment={po.attachment}
                  busy={busyId === po.id}
                  onBusyChange={(b) => setBusyId(b ? po.id : null)}
                />
              </div>
              <div className="head-actions">
                <span className={`badge ${status}`}>{STATUS_LABEL[status]}</span>
                <button
                  type="button"
                  className="button danger small"
                  disabled={busyId === po.id}
                  onClick={() =>
                    run(po.id, `/api/projects/${projectId}/purchase-orders/${po.id}`, `Delete purchase order ${po.poNumber}?`)
                  }
                >
                  Delete PO
                </button>
              </div>
            </header>
            {po.notes ? <p className="po-notes">{po.notes}</p> : null}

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
                {po.lines.map((line) => {
                  const ls = lineStatus(po, line);
                  return (
                    <tr key={line.id} className={`line-${ls}`}>
                      <td>{line.description}</td>
                      <td className="num">{formatQty(line.quantity)}</td>
                      <td className="num">{formatQty(receivedQtyForLine(po, line.id))}</td>
                      <td className="num">{formatMoney(line.unitPrice)}</td>
                      <td className="num">{formatMoney(line.quantity * line.unitPrice)}</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={4}>Subtotal</td>
                  <td className="num">{formatMoney(poSubtotal(po))}</td>
                </tr>
                <tr>
                  <td colSpan={4}>Tax</td>
                  <td className="num">{formatMoney(po.tax)}</td>
                </tr>
                <tr>
                  <td colSpan={4}>Shipping</td>
                  <td className="num">{formatMoney(po.shipping)}</td>
                </tr>
                <tr className="total-row">
                  <td colSpan={4}>Total</td>
                  <td className="num">{formatMoney(poTotal(po))}</td>
                </tr>
              </tfoot>
            </table>

            {po.receipts.length > 0 ? (
              <ul className="receipt-list" aria-label="Receipts">
                {po.receipts.map((r) => (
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
                      onClick={() => run(r.id, `/api/projects/${projectId}/receipts/${r.id}`)}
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
