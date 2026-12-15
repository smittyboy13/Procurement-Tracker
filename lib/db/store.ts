import type {
  CardPurchase,
  CardReceipt,
  LaborEntry,
  NewCardPurchaseInput,
  NewCardReceiptInput,
  NewLaborEntryInput,
  NewPoInput,
  NewProjectInput,
  NewReceiptInput,
  Project,
  ProjectSummary,
  PurchaseOrder,
  Receipt,
  UpdateProjectInput,
} from "../types";

export interface Store {
  listProjects(): Promise<Project[]>;
  getProject(id: string): Promise<Project | null>;
  createProject(input: NewProjectInput): Promise<Project>;
  updateProject(id: string, patch: UpdateProjectInput): Promise<Project | null>;
  deleteProject(id: string): Promise<boolean>;

  listPurchaseOrders(projectId: string): Promise<PurchaseOrder[]>;
  getPurchaseOrder(id: string): Promise<PurchaseOrder | null>;
  createPurchaseOrder(projectId: string, input: NewPoInput): Promise<PurchaseOrder>;
  deletePurchaseOrder(id: string): Promise<boolean>;
  setPurchaseOrderAttachment(
    projectId: string,
    poId: string,
    attachment: { fileName: string; contentType: string; data: Buffer },
  ): Promise<PurchaseOrder | null>;
  getPurchaseOrderAttachment(
    projectId: string,
    poId: string,
  ): Promise<{ fileName: string; contentType: string; data: Buffer } | null>;

  createReceipt(projectId: string, input: NewReceiptInput): Promise<Receipt>;
  deleteReceipt(projectId: string, id: string): Promise<boolean>;

  listCardPurchases(projectId: string): Promise<CardPurchase[]>;
  createCardPurchase(
    projectId: string,
    input: NewCardPurchaseInput,
    attachment?: { fileName: string; contentType: string; data: Buffer },
  ): Promise<CardPurchase>;
  getCardPurchaseAttachment(
    projectId: string,
    cardId: string,
  ): Promise<{ fileName: string; contentType: string; data: Buffer } | null>;
  setCardPurchaseAttachment(
    projectId: string,
    cardId: string,
    attachment: { fileName: string; contentType: string; data: Buffer },
  ): Promise<CardPurchase | null>;
  deleteCardPurchase(projectId: string, id: string): Promise<boolean>;

  createCardReceipt(projectId: string, input: NewCardReceiptInput): Promise<CardReceipt>;
  deleteCardReceipt(projectId: string, cardId: string, receiptId: string): Promise<boolean>;

  listLaborEntries(projectId: string): Promise<LaborEntry[]>;
  createLaborEntry(projectId: string, input: NewLaborEntryInput): Promise<LaborEntry>;
  deleteLaborEntry(projectId: string, id: string): Promise<boolean>;

  getProjectSummary(projectId: string): Promise<ProjectSummary | null>;
  listProjectSummaries(): Promise<ProjectSummary[]>;
}

export class StoreError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
