import { round2 } from "../money";
import { cardTotal } from "../card-math";
import type {
  CardPurchase,
  CardReceipt,
  LaborEntry,
  PoLine,
  Project,
  PurchaseOrder,
  Receipt,
} from "../types";

export function num(value: unknown, fallback = 0): number {
  if (value === null || value === undefined || value === "") return fallback;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export function str(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : value == null ? fallback : String(value);
}

export function isoDate(value: unknown): string {
  if (value instanceof Date) {
    const m = String(value.getMonth() + 1).padStart(2, "0");
    const d = String(value.getDate()).padStart(2, "0");
    return `${value.getFullYear()}-${m}-${d}`;
  }
  const s = str(value);
  return s.length >= 10 ? s.slice(0, 10) : s;
}

export function isoTimestamp(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  return str(value, new Date(0).toISOString());
}

export function normalizeProject(raw: Record<string, unknown>): Project {
  return {
    id: str(raw.id),
    name: str(raw.name),
    budget: num(raw.budget),
    materialsTax: num(raw.materialsTax ?? raw.materials_tax),
    laborBudget: num(raw.laborBudget ?? raw.labor_budget),
    createdAt: isoTimestamp(raw.createdAt ?? raw.created_at),
  };
}

export function normalizeReceipt(raw: Record<string, unknown>): Receipt {
  return {
    id: str(raw.id),
    poId: str(raw.poId ?? raw.po_id),
    lineId: str(raw.lineId ?? raw.line_id),
    quantity: num(raw.quantity),
    receivedAt: isoDate(raw.receivedAt ?? raw.received_at),
    note: str(raw.note),
    createdAt: isoTimestamp(raw.createdAt ?? raw.created_at),
  };
}

export function normalizeLine(raw: Record<string, unknown>): PoLine {
  return {
    id: str(raw.id),
    description: str(raw.description),
    quantity: num(raw.quantity, 1),
    unitPrice: num(raw.unitPrice ?? raw.unit_price),
  };
}

export function normalizePo(raw: Record<string, unknown>): PurchaseOrder {
  const lines = Array.isArray(raw.lines)
    ? (raw.lines as Record<string, unknown>[]).map(normalizeLine)
    : [];
  const receipts = Array.isArray(raw.receipts)
    ? (raw.receipts as Record<string, unknown>[]).map(normalizeReceipt)
    : [];
  const attachmentName = str(raw.attachmentFileName ?? raw.attachment_file_name);
  const attachmentType = str(raw.attachmentContentType ?? raw.attachment_content_type);
  return {
    id: str(raw.id),
    projectId: str(raw.projectId ?? raw.project_id),
    poNumber: str(raw.poNumber ?? raw.po_number),
    description: str(raw.description),
    vendor: str(raw.vendor),
    orderedAt: isoDate(raw.orderedAt ?? raw.ordered_at),
    notes: str(raw.notes),
    tax: num(raw.tax),
    shipping: num(raw.shipping),
    attachment: attachmentName
      ? { fileName: attachmentName, contentType: attachmentType || "application/octet-stream" }
      : null,
    lines,
    receipts,
    createdAt: isoTimestamp(raw.createdAt ?? raw.created_at),
  };
}

export function normalizeCardReceipt(raw: Record<string, unknown>): CardReceipt {
  return {
    id: str(raw.id),
    cardId: str(raw.cardId ?? raw.card_id),
    lineId: str(raw.lineId ?? raw.line_id),
    quantity: num(raw.quantity),
    receivedAt: isoDate(raw.receivedAt ?? raw.received_at),
    note: str(raw.note),
    createdAt: isoTimestamp(raw.createdAt ?? raw.created_at),
  };
}

function legacyCardLines(raw: Record<string, unknown>): PoLine[] {
  if (Array.isArray(raw.lines) && raw.lines.length > 0) {
    return (raw.lines as Record<string, unknown>[]).map(normalizeLine);
  }
  const header = str(raw.description);
  const legacyAmount = num(raw.amount);
  if (header || legacyAmount > 0) {
    return [
      {
        id: `${str(raw.id)}-legacy-line`,
        description: header || "Purchase",
        quantity: 1,
        unitPrice: legacyAmount,
      },
    ];
  }
  return [];
}

function legacyCardReceipts(raw: Record<string, unknown>, lines: PoLine[]): CardReceipt[] {
  if (Array.isArray(raw.receipts)) {
    return (raw.receipts as Record<string, unknown>[]).map(normalizeCardReceipt);
  }
  if (lines.length === 1 && lines[0].quantity > 0 && num(raw.amount) > 0) {
    return [
      {
        id: `${str(raw.id)}-legacy-recv`,
        cardId: str(raw.id),
        lineId: lines[0].id,
        quantity: lines[0].quantity,
        receivedAt: isoDate(raw.purchasedAt ?? raw.purchased_at),
        note: "",
        createdAt: isoTimestamp(raw.createdAt ?? raw.created_at),
      },
    ];
  }
  return [];
}

export function normalizeCardPurchase(raw: Record<string, unknown>): CardPurchase {
  const lines = legacyCardLines(raw);
  const receipts = legacyCardReceipts(raw, lines);
  const attachmentName = str(raw.attachmentFileName ?? raw.attachment_file_name);
  const attachmentType = str(raw.attachmentContentType ?? raw.attachment_content_type);
  const card: CardPurchase = {
    id: str(raw.id),
    projectId: str(raw.projectId ?? raw.project_id),
    description: str(raw.description),
    vendor: str(raw.vendor),
    tax: num(raw.tax),
    shipping: num(raw.shipping),
    attachment: attachmentName ? { fileName: attachmentName, contentType: attachmentType || "application/octet-stream" } : null,
    amount: 0,
    lines,
    receipts,
    purchasedAt: isoDate(raw.purchasedAt ?? raw.purchased_at),
    createdAt: isoTimestamp(raw.createdAt ?? raw.created_at),
  };
  card.amount = cardTotal(card);
  return card;
}

export function normalizeLaborEntry(raw: Record<string, unknown>): LaborEntry {
  const hours = num(raw.hours);
  let hourlyRate = num(raw.hourlyRate ?? raw.hourly_rate);
  const storedAmount = num(raw.amount);
  if (hourlyRate === 0 && hours > 0 && storedAmount > 0) {
    hourlyRate = round2(storedAmount / hours);
  }
  return {
    id: str(raw.id),
    projectId: str(raw.projectId ?? raw.project_id),
    workedOn: isoDate(raw.workedOn ?? raw.worked_on),
    worker: str(raw.worker),
    laborCode: str(raw.laborCode ?? raw.labor_code).toUpperCase(),
    description: str(raw.description),
    hours,
    hourlyRate,
    amount: round2(hours * hourlyRate) || storedAmount,
    createdAt: isoTimestamp(raw.createdAt ?? raw.created_at),
  };
}
