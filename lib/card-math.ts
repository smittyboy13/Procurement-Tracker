import { round2 } from "./money";
import type { CardPurchase } from "./types";

export function cardSubtotal(card: Pick<CardPurchase, "lines">): number {
  return round2(card.lines.reduce((sum, l) => sum + l.quantity * l.unitPrice, 0));
}

export function cardHardwarePlaced(card: Pick<CardPurchase, "lines" | "shipping">): number {
  return round2(cardSubtotal(card) + card.shipping);
}

export function cardTaxPlaced(card: Pick<CardPurchase, "tax">): number {
  return round2(card.tax);
}

export function cardTotal(card: Pick<CardPurchase, "lines" | "tax" | "shipping">): number {
  return round2(cardHardwarePlaced(card) + cardTaxPlaced(card));
}

export function receivedQtyForCardLine(card: Pick<CardPurchase, "receipts">, lineId: string): number {
  return round2(card.receipts.filter((r) => r.lineId === lineId).reduce((sum, r) => sum + r.quantity, 0));
}

export function cardReceivedValue(card: CardPurchase): number {
  return round2(
    card.lines.reduce((sum, l) => sum + Math.min(l.quantity, receivedQtyForCardLine(card, l.id)) * l.unitPrice, 0),
  );
}