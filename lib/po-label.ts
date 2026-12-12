import type { PurchaseOrder } from "./types";

/** Short label for PO number + description (falls back to vendor when description is empty). */
export function poDisplayLabel(po: Pick<PurchaseOrder, "poNumber" | "description" | "vendor">): string {
  const desc = po.description.trim();
  if (desc) return `${po.poNumber} · ${desc}`;
  return `${po.poNumber} · ${po.vendor}`;
}