import { round2 } from "./money";
import type { PurchaseOrder } from "./types";

export function linesSubtotal(lines: { quantity: number; unitPrice: number }[]): number {
  return round2(lines.reduce((sum, l) => sum + l.quantity * l.unitPrice, 0));
}

export function poSubtotal(po: Pick<PurchaseOrder, "lines">): number {
  return linesSubtotal(po.lines);
}

export function poTotal(po: Pick<PurchaseOrder, "lines" | "tax" | "shipping">): number {
  return round2(poSubtotal(po) + po.tax + po.shipping);
}

export function receivedQtyForLine(po: Pick<PurchaseOrder, "receipts">, lineId: string): number {
  return po.receipts.filter((r) => r.lineId === lineId).reduce((sum, r) => sum + r.quantity, 0);
}

export function poReceivedValue(po: PurchaseOrder): number {
  return round2(
    po.lines.reduce((sum, l) => sum + Math.min(l.quantity, receivedQtyForLine(po, l.id)) * l.unitPrice, 0),
  );
}
