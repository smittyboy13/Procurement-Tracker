import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { round2, todayIso } from "../money";
import { receivedQtyForLine } from "../po-math";
import type { PurchaseOrder } from "../types";
import {
  normalizeCardPurchase,
  normalizeLaborEntry,
  normalizePo,
  normalizeProject,
  normalizeReceipt,
} from "./normalize";
import { type Store, StoreError } from "./store";
import { buildProjectSummary } from "./summary";

type Raw = Record<string, unknown>;
type FileData = {
  projects: Raw[];
  purchaseOrders: Raw[];
  cardPurchases: Raw[];
  laborEntries: Raw[];
};

const STORE_PATH = process.env.STORE_PATH?.trim() || path.join(process.cwd(), "data", "store.json");

let queue: Promise<unknown> = Promise.resolve();

function serialize<T>(fn: () => Promise<T>): Promise<T> {
  const next = queue.then(fn, fn);
  queue = next.catch(() => undefined);
  return next;
}

async function load(): Promise<FileData> {
  try {
    const text = await readFile(STORE_PATH, "utf8");
    const parsed = JSON.parse(text) as Partial<FileData>;
    return {
      projects: parsed.projects ?? [],
      purchaseOrders: parsed.purchaseOrders ?? [],
      cardPurchases: parsed.cardPurchases ?? [],
      laborEntries: parsed.laborEntries ?? [],
    };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return { projects: [], purchaseOrders: [], cardPurchases: [], laborEntries: [] };
    }
    throw error;
  }
}

async function save(data: FileData): Promise<void> {
  await mkdir(path.dirname(STORE_PATH), { recursive: true });
  const tmp = `${STORE_PATH}.tmp`;
  await writeFile(tmp, JSON.stringify(data, null, 2), "utf8");
  await rename(tmp, STORE_PATH);
}

function read<T>(fn: (data: FileData) => T): Promise<T> {
  return serialize(async () => fn(await load()));
}

function mutate<T>(fn: (data: FileData) => T): Promise<T> {
  return serialize(async () => {
    const data = await load();
    const result = fn(data);
    await save(data);
    return result;
  });
}

const byCreated = <T extends { createdAt: string }>(a: T, b: T) => a.createdAt.localeCompare(b.createdAt);

function posFor(data: FileData, projectId: string): PurchaseOrder[] {
  return data.purchaseOrders
    .filter((p) => p.projectId === projectId)
    .map(normalizePo)
    .sort((a, b) => b.orderedAt.localeCompare(a.orderedAt) || b.createdAt.localeCompare(a.createdAt));
}

function summaryFor(data: FileData, projectId: string) {
  const raw = data.projects.find((p) => p.id === projectId);
  if (!raw) return null;
  return buildProjectSummary(
    normalizeProject(raw),
    posFor(data, projectId),
    data.cardPurchases.filter((c) => c.projectId === projectId).map(normalizeCardPurchase),
    data.laborEntries.filter((e) => e.projectId === projectId).map(normalizeLaborEntry),
  );
}

export const fileStore: Store = {
  listProjects: () =>
    read((d) =>
      d.projects
        .map(normalizeProject)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    ),

  getProject: (id) =>
    read((d) => {
      const raw = d.projects.find((p) => p.id === id);
      return raw ? normalizeProject(raw) : null;
    }),

  createProject: (input) =>
    mutate((d) => {
      const raw: Raw = {
        id: randomUUID(),
        name: input.name,
        budget: input.budget,
        laborBudget: input.laborBudget,
        createdAt: new Date().toISOString(),
      };
      d.projects.push(raw);
      return normalizeProject(raw);
    }),

  updateProject: (id, patch) =>
    mutate((d) => {
      const raw = d.projects.find((p) => p.id === id);
      if (!raw) return null;
      if (patch.name !== undefined) raw.name = patch.name;
      if (patch.budget !== undefined) raw.budget = patch.budget;
      if (patch.laborBudget !== undefined) raw.laborBudget = patch.laborBudget;
      return normalizeProject(raw);
    }),

  deleteProject: (id) =>
    mutate((d) => {
      const before = d.projects.length;
      d.projects = d.projects.filter((p) => p.id !== id);
      d.purchaseOrders = d.purchaseOrders.filter((p) => p.projectId !== id);
      d.cardPurchases = d.cardPurchases.filter((p) => p.projectId !== id);
      d.laborEntries = d.laborEntries.filter((p) => p.projectId !== id);
      return d.projects.length < before;
    }),

  listPurchaseOrders: (projectId) => read((d) => posFor(d, projectId)),

  getPurchaseOrder: (id) =>
    read((d) => {
      const raw = d.purchaseOrders.find((p) => p.id === id);
      return raw ? normalizePo(raw) : null;
    }),

  createPurchaseOrder: (projectId, input) =>
    mutate((d) => {
      if (!d.projects.some((p) => p.id === projectId)) throw new StoreError("Project not found", 404);
      const raw: Raw = {
        id: randomUUID(),
        projectId,
        poNumber: input.poNumber,
        vendor: input.vendor,
        orderedAt: input.orderedAt || todayIso(),
        notes: input.notes,
        tax: input.tax,
        shipping: input.shipping,
        lines: input.lines.map((l) => ({ id: randomUUID(), ...l })),
        receipts: [],
        createdAt: new Date().toISOString(),
      };
      d.purchaseOrders.push(raw);
      return normalizePo(raw);
    }),

  deletePurchaseOrder: (id) =>
    mutate((d) => {
      const before = d.purchaseOrders.length;
      d.purchaseOrders = d.purchaseOrders.filter((p) => p.id !== id);
      return d.purchaseOrders.length < before;
    }),

  createReceipt: (projectId, input) =>
    mutate((d) => {
      const raw = d.purchaseOrders.find((p) => p.id === input.poId && p.projectId === projectId);
      if (!raw) throw new StoreError("Purchase order not found", 404);
      const po = normalizePo(raw);
      const line = po.lines.find((l) => l.id === input.lineId);
      if (!line) throw new StoreError("Line not found on purchase order", 404);
      const remaining = round2(line.quantity - receivedQtyForLine(po, line.id));
      if (input.quantity > remaining + 1e-6) {
        throw new StoreError(`Only ${remaining} left to receive on this line`, 409);
      }
      const receipt: Raw = {
        id: randomUUID(),
        poId: po.id,
        lineId: line.id,
        quantity: input.quantity,
        receivedAt: input.receivedAt || todayIso(),
        note: input.note,
        createdAt: new Date().toISOString(),
      };
      const receipts = Array.isArray(raw.receipts) ? (raw.receipts as Raw[]) : [];
      receipts.push(receipt);
      raw.receipts = receipts;
      return normalizeReceipt(receipt);
    }),

  getReceiptProjectId: (receiptId) =>
    read((d) => {
      for (const raw of d.purchaseOrders) {
        const receipts = Array.isArray(raw.receipts) ? (raw.receipts as Raw[]) : [];
        if (receipts.some((r) => r.id === receiptId)) {
          return String(raw.projectId);
        }
      }
      return null;
    }),

  deleteReceipt: (id) =>
    mutate((d) => {
      for (const raw of d.purchaseOrders) {
        const receipts = Array.isArray(raw.receipts) ? (raw.receipts as Raw[]) : [];
        const next = receipts.filter((r) => r.id !== id);
        if (next.length < receipts.length) {
          raw.receipts = next;
          return true;
        }
      }
      return false;
    }),

  listCardPurchases: (projectId) =>
    read((d) =>
      d.cardPurchases
        .filter((c) => c.projectId === projectId)
        .map(normalizeCardPurchase)
        .sort((a, b) => b.purchasedAt.localeCompare(a.purchasedAt) || byCreated(b, a)),
    ),

  getCardPurchase: (id) =>
    read((d) => {
      const raw = d.cardPurchases.find((c) => c.id === id);
      return raw ? normalizeCardPurchase(raw) : null;
    }),

  createCardPurchase: (projectId, input) =>
    mutate((d) => {
      if (!d.projects.some((p) => p.id === projectId)) throw new StoreError("Project not found", 404);
      const raw: Raw = {
        id: randomUUID(),
        projectId,
        description: input.description,
        vendor: input.vendor,
        amount: input.amount,
        purchasedAt: input.purchasedAt || todayIso(),
        createdAt: new Date().toISOString(),
      };
      d.cardPurchases.push(raw);
      return normalizeCardPurchase(raw);
    }),

  deleteCardPurchase: (id) =>
    mutate((d) => {
      const before = d.cardPurchases.length;
      d.cardPurchases = d.cardPurchases.filter((c) => c.id !== id);
      return d.cardPurchases.length < before;
    }),

  listLaborEntries: (projectId) =>
    read((d) =>
      d.laborEntries
        .filter((e) => e.projectId === projectId)
        .map(normalizeLaborEntry)
        .sort((a, b) => b.workedOn.localeCompare(a.workedOn) || byCreated(b, a)),
    ),

  getLaborEntry: (id) =>
    read((d) => {
      const raw = d.laborEntries.find((e) => e.id === id);
      return raw ? normalizeLaborEntry(raw) : null;
    }),

  createLaborEntry: (projectId, input) =>
    mutate((d) => {
      if (!d.projects.some((p) => p.id === projectId)) throw new StoreError("Project not found", 404);
      const raw: Raw = {
        id: randomUUID(),
        projectId,
        workedOn: input.workedOn || todayIso(),
        worker: input.worker,
        description: input.description,
        hours: input.hours,
        hourlyRate: input.hourlyRate,
        amount: round2(input.hours * input.hourlyRate),
        createdAt: new Date().toISOString(),
      };
      d.laborEntries.push(raw);
      return normalizeLaborEntry(raw);
    }),

  deleteLaborEntry: (id) =>
    mutate((d) => {
      const before = d.laborEntries.length;
      d.laborEntries = d.laborEntries.filter((e) => e.id !== id);
      return d.laborEntries.length < before;
    }),

  getProjectSummary: (projectId) => read((d) => summaryFor(d, projectId)),

  listProjectSummaries: () =>
    read((d) =>
      d.projects
        .map(normalizeProject)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((p) => summaryFor(d, p.id))
        .filter((s): s is NonNullable<typeof s> => s !== null),
    ),
};
