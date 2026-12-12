import { receivedQtyForLine } from "./po-math";
import type { PoLine, PurchaseOrder } from "./types";

const EPS = 1e-6;

export type LineStatus = "placed" | "partial" | "received";

export function lineRemaining(po: Pick<PurchaseOrder, "receipts">, line: PoLine): number {
  return Math.max(0, line.quantity - receivedQtyForLine(po, line.id));
}

export function lineStatus(po: Pick<PurchaseOrder, "receipts">, line: PoLine): LineStatus {
  const received = receivedQtyForLine(po, line.id);
  if (received <= EPS) return "placed";
  if (received + EPS >= line.quantity) return "received";
  return "partial";
}

export function isLineOpen(po: Pick<PurchaseOrder, "receipts">, line: PoLine): boolean {
  return lineRemaining(po, line) > EPS;
}

export function openLines(po: PurchaseOrder): PoLine[] {
  return po.lines.filter((line) => isLineOpen(po, line));
}

export function hasOpenLines(po: PurchaseOrder): boolean {
  return openLines(po).length > 0;
}

export function openPurchaseOrders(pos: PurchaseOrder[]): PurchaseOrder[] {
  return pos.filter(hasOpenLines);
}

export function poStatus(po: PurchaseOrder): LineStatus {
  if (po.lines.length === 0) return "placed";
  const statuses = po.lines.map((l) => lineStatus(po, l));
  if (statuses.every((s) => s === "received")) return "received";
  if (statuses.every((s) => s === "placed")) return "placed";
  return "partial";
}
