import { cardTotal } from "./card-math";
import { poTotal } from "./po-math";
import { poStatus } from "./receipt-open";
import type { CardPurchase, PurchaseOrder } from "./types";

export type PoSortKey = "status" | "date-desc" | "date-asc" | "number" | "vendor" | "total-desc" | "total-asc";

export type CardSortKey = "date-desc" | "date-asc" | "description" | "vendor" | "amount-desc" | "amount-asc";

const STATUS_ORDER = { placed: 0, partial: 1, received: 2 } as const;

export function sortPurchaseOrders(pos: PurchaseOrder[], key: PoSortKey): PurchaseOrder[] {
  const copy = [...pos];
  switch (key) {
    case "status":
      return copy.sort((a, b) => {
        const byStatus = STATUS_ORDER[poStatus(a)] - STATUS_ORDER[poStatus(b)];
        if (byStatus !== 0) return byStatus;
        return b.orderedAt.localeCompare(a.orderedAt);
      });
    case "date-desc":
      return copy.sort((a, b) => b.orderedAt.localeCompare(a.orderedAt) || a.poNumber.localeCompare(b.poNumber));
    case "date-asc":
      return copy.sort((a, b) => a.orderedAt.localeCompare(b.orderedAt) || a.poNumber.localeCompare(b.poNumber));
    case "number":
      return copy.sort((a, b) => a.poNumber.localeCompare(b.poNumber, undefined, { numeric: true }));
    case "vendor":
      return copy.sort(
        (a, b) => a.vendor.localeCompare(b.vendor) || b.orderedAt.localeCompare(a.orderedAt),
      );
    case "total-desc":
      return copy.sort((a, b) => poTotal(b) - poTotal(a) || b.orderedAt.localeCompare(a.orderedAt));
    case "total-asc":
      return copy.sort((a, b) => poTotal(a) - poTotal(b) || a.orderedAt.localeCompare(b.orderedAt));
    default:
      return copy;
  }
}

export function sortCardPurchases(purchases: CardPurchase[], key: CardSortKey): CardPurchase[] {
  const copy = [...purchases];
  switch (key) {
    case "date-desc":
      return copy.sort((a, b) => b.purchasedAt.localeCompare(a.purchasedAt));
    case "date-asc":
      return copy.sort((a, b) => a.purchasedAt.localeCompare(b.purchasedAt));
    case "description":
      return copy.sort(
        (a, b) => a.description.localeCompare(b.description) || b.purchasedAt.localeCompare(a.purchasedAt),
      );
    case "vendor":
      return copy.sort(
        (a, b) => (a.vendor || "").localeCompare(b.vendor || "") || b.purchasedAt.localeCompare(a.purchasedAt),
      );
    case "amount-desc":
      return copy.sort(
        (a, b) => cardTotal(b) - cardTotal(a) || b.purchasedAt.localeCompare(a.purchasedAt),
      );
    case "amount-asc":
      return copy.sort(
        (a, b) => cardTotal(a) - cardTotal(b) || a.purchasedAt.localeCompare(b.purchasedAt),
      );
    default:
      return copy;
  }
}