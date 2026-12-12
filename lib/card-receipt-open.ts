import { receivedQtyForCardLine } from "./card-math";
import type { CardPurchase, PoLine } from "./types";
import type { LineStatus } from "./receipt-open";

const EPS = 1e-6;

export function cardLineRemaining(card: Pick<CardPurchase, "receipts">, line: PoLine): number {
  return Math.max(0, line.quantity - receivedQtyForCardLine(card, line.id));
}

export function cardLineStatus(card: Pick<CardPurchase, "receipts">, line: PoLine): LineStatus {
  const received = receivedQtyForCardLine(card, line.id);
  if (received <= EPS) return "placed";
  if (received + EPS >= line.quantity) return "received";
  return "partial";
}

export function openCardLines(card: CardPurchase): PoLine[] {
  return card.lines.filter((line) => cardLineRemaining(card, line) > EPS);
}

export function hasOpenCardLines(card: CardPurchase): boolean {
  return openCardLines(card).length > 0;
}

export function openCardPurchases(cards: CardPurchase[]): CardPurchase[] {
  return cards.filter(hasOpenCardLines);
}

export function cardPurchaseStatus(card: CardPurchase): LineStatus {
  if (card.lines.length === 0) return "placed";
  const statuses = card.lines.map((l) => cardLineStatus(card, l));
  if (statuses.every((s) => s === "received")) return "received";
  if (statuses.every((s) => s === "placed")) return "placed";
  return "partial";
}