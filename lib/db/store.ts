import type {
  CardPurchase,
  LaborEntry,
  NewCardPurchaseInput,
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

  createReceipt(projectId: string, input: NewReceiptInput): Promise<Receipt>;
  getReceiptProjectId(receiptId: string): Promise<string | null>;
  deleteReceipt(id: string): Promise<boolean>;

  listCardPurchases(projectId: string): Promise<CardPurchase[]>;
  getCardPurchase(id: string): Promise<CardPurchase | null>;
  createCardPurchase(projectId: string, input: NewCardPurchaseInput): Promise<CardPurchase>;
  deleteCardPurchase(id: string): Promise<boolean>;

  listLaborEntries(projectId: string): Promise<LaborEntry[]>;
  getLaborEntry(id: string): Promise<LaborEntry | null>;
  createLaborEntry(projectId: string, input: NewLaborEntryInput): Promise<LaborEntry>;
  deleteLaborEntry(id: string): Promise<boolean>;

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
