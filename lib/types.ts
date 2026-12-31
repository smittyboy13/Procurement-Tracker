export type Project = {
  id: string;
  name: string;
  /** Hardware / materials budget (before tax allowance). */
  budget: number;
  /** Tax allowance added to materials budget for totals and remaining. */
  materialsTax: number;
  laborBudget: number;
  createdAt: string;
};

export type Receipt = {
  id: string;
  poId: string;
  lineId: string;
  quantity: number;
  receivedAt: string;
  note: string;
  createdAt: string;
};

export type PoLine = {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
};

export type AttachmentMeta = {
  fileName: string;
  contentType: string;
};

export type PurchaseOrder = {
  id: string;
  projectId: string;
  poNumber: string;
  /** Short summary shown beside the PO number in lists and receive dropdowns. */
  description: string;
  vendor: string;
  orderedAt: string;
  notes: string;
  tax: number;
  shipping: number;
  attachment: AttachmentMeta | null;
  lines: PoLine[];
  receipts: Receipt[];
  createdAt: string;
};

export type CardReceipt = {
  id: string;
  cardId: string;
  lineId: string;
  quantity: number;
  receivedAt: string;
  note: string;
  createdAt: string;
};

export type CardPurchase = {
  id: string;
  projectId: string;
  description: string;
  vendor: string;
  tax: number;
  shipping: number;
  attachment: AttachmentMeta | null;
  /** Line subtotal + tax + shipping; kept for sorting and legacy rows. */
  amount: number;
  lines: PoLine[];
  receipts: CardReceipt[];
  purchasedAt: string;
  createdAt: string;
};

export type LaborEntry = {
  id: string;
  projectId: string;
  workedOn: string;
  worker: string;
  laborCode: string;
  description: string;
  hours: number;
  hourlyRate: number;
  amount: number;
  createdAt: string;
};

export type ProjectSummary = {
  project: Project;
  budget: number;
  materialsTax: number;
  materialsBudgetTotal: number;
  poCount: number;
  poTotal: number;
  cardTotal: number;
  committed: number;
  hardwareCommitted: number;
  taxCommitted: number;
  hardwareRemaining: number;
  taxRemaining: number;
  receivedValue: number;
  remaining: number;
  laborBudget: number;
  laborHours: number;
  laborSpent: number;
  laborRemaining: number;
};

export type NewProjectInput = { name: string; budget: number; materialsTax: number; laborBudget: number };
export type UpdateProjectInput = Partial<NewProjectInput>;

export type NewPoInput = {
  poNumber: string;
  description: string;
  vendor: string;
  orderedAt: string;
  notes: string;
  tax: number;
  shipping: number;
  lines: { description: string; quantity: number; unitPrice: number }[];
};

export type NewReceiptInput = {
  poId: string;
  lineId: string;
  quantity: number;
  receivedAt: string;
  note: string;
};

export type NewCardPurchaseInput = {
  description: string;
  vendor: string;
  purchasedAt: string;
  tax: number;
  shipping: number;
  lines: { description: string; quantity: number; unitPrice: number }[];
};

export type NewCardReceiptInput = {
  cardId: string;
  lineId: string;
  quantity: number;
  receivedAt: string;
  note: string;
};

export type NewLaborEntryInput = {
  workedOn: string;
  worker: string;
  laborCode: string;
  description: string;
  hours: number;
  hourlyRate: number;
};
