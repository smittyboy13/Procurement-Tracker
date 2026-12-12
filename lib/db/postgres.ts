import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import pg from "pg";
import { round2, todayIso } from "../money";
import { receivedQtyForLine } from "../po-math";
import type { CardPurchase, LaborEntry, Project, PurchaseOrder, Receipt } from "../types";
import {
  normalizeCardPurchase,
  normalizeLaborEntry,
  normalizePo,
  normalizeProject,
  normalizeReceipt,
} from "./normalize";
import { type Store, StoreError } from "./store";
import { buildProjectSummary } from "./summary";

pg.types.setTypeParser(1082, (value: string) => value);

type Row = Record<string, unknown>;
type Queryable = { query: (text: string, params?: unknown[]) => Promise<{ rows: Row[] }> };

const globalCache = globalThis as unknown as {
  procurementPool?: pg.Pool;
  procurementReady?: Promise<void>;
};

function pool(): pg.Pool {
  globalCache.procurementPool ??= new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
  });
  return globalCache.procurementPool;
}

async function migrate(): Promise<void> {
  const client = await pool().connect();
  try {
    await client.query("select pg_advisory_lock(7272741)");
    await client.query(
      "create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())",
    );
    const done = new Set(
      (await client.query("select name from schema_migrations")).rows.map((r) => String(r.name)),
    );
    const dir = path.join(process.cwd(), "migrations");
    const files = (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort();
    for (const file of files.filter((f) => !done.has(f))) {
      await client.query("begin");
      try {
        await client.query(await readFile(path.join(dir, file), "utf8"));
        await client.query("insert into schema_migrations (name) values ($1)", [file]);
        await client.query("commit");
      } catch (error) {
        await client.query("rollback");
        throw error;
      }
    }
  } finally {
    await client.query("select pg_advisory_unlock(7272741)").catch(() => undefined);
    client.release();
  }
}

function ready(): Promise<void> {
  globalCache.procurementReady ??= migrate().catch((error) => {
    globalCache.procurementReady = undefined;
    throw error;
  });
  return globalCache.procurementReady;
}

async function q(text: string, params: unknown[] = [], db?: Queryable): Promise<Row[]> {
  await ready();
  return (await (db ?? pool()).query(text, params)).rows;
}

async function transaction<T>(fn: (db: Queryable) => Promise<T>): Promise<T> {
  await ready();
  const client = await pool().connect();
  try {
    await client.query("begin");
    const result = await fn(client);
    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

async function loadPos(whereSql: string, params: unknown[]): Promise<PurchaseOrder[]> {
  const pos = await q(
    `select * from purchase_orders ${whereSql} order by ordered_at desc, created_at desc`,
    params,
  );
  if (pos.length === 0) return [];
  const ids = pos.map((p) => p.id);
  const [lines, receipts] = await Promise.all([
    q("select * from po_lines where po_id = any($1) order by position, id", [ids]),
    q("select * from receipts where po_id = any($1) order by received_at, created_at", [ids]),
  ]);
  return pos.map((po) =>
    normalizePo({
      ...po,
      lines: lines.filter((l) => l.po_id === po.id),
      receipts: receipts.filter((r) => r.po_id === po.id),
    }),
  );
}

async function summaryFor(project: Project) {
  const [pos, cards, labor] = await Promise.all([
    loadPos("where project_id = $1", [project.id]),
    q("select * from card_purchases where project_id = $1", [project.id]),
    q("select * from labor_entries where project_id = $1", [project.id]),
  ]);
  return buildProjectSummary(
    project,
    pos,
    cards.map(normalizeCardPurchase),
    labor.map(normalizeLaborEntry),
  );
}

export const postgresStore: Store = {
  async listProjects() {
    return (await q("select * from projects order by created_at desc")).map(normalizeProject);
  },

  async getProject(id) {
    const rows = await q("select * from projects where id = $1", [id]);
    return rows[0] ? normalizeProject(rows[0]) : null;
  },

  async createProject(input) {
    const rows = await q(
      "insert into projects (id, name, budget, labor_budget) values ($1, $2, $3, $4) returning *",
      [randomUUID(), input.name, input.budget, input.laborBudget],
    );
    return normalizeProject(rows[0]);
  },

  async updateProject(id, patch) {
    const rows = await q(
      `update projects set
         name = coalesce($2, name),
         budget = coalesce($3, budget),
         labor_budget = coalesce($4, labor_budget)
       where id = $1 returning *`,
      [id, patch.name ?? null, patch.budget ?? null, patch.laborBudget ?? null],
    );
    return rows[0] ? normalizeProject(rows[0]) : null;
  },

  async deleteProject(id) {
    return (await q("delete from projects where id = $1 returning id", [id])).length > 0;
  },

  listPurchaseOrders: (projectId) => loadPos("where project_id = $1", [projectId]),

  async getPurchaseOrder(id) {
    return (await loadPos("where id = $1", [id]))[0] ?? null;
  },

  async createPurchaseOrder(projectId, input) {
    const id = await transaction(async (db) => {
      const project = await q("select id from projects where id = $1", [projectId], db);
      if (!project[0]) throw new StoreError("Project not found", 404);
      const poId = randomUUID();
      await q(
        `insert into purchase_orders (id, project_id, po_number, vendor, ordered_at, notes, tax, shipping)
         values ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          poId,
          projectId,
          input.poNumber,
          input.vendor,
          input.orderedAt || todayIso(),
          input.notes,
          input.tax,
          input.shipping,
        ],
        db,
      );
      for (const [position, line] of input.lines.entries()) {
        await q(
          `insert into po_lines (id, po_id, position, description, quantity, unit_price)
           values ($1, $2, $3, $4, $5, $6)`,
          [randomUUID(), poId, position, line.description, line.quantity, line.unitPrice],
          db,
        );
      }
      return poId;
    });
    return (await loadPos("where id = $1", [id]))[0];
  },

  async deletePurchaseOrder(id) {
    return (await q("delete from purchase_orders where id = $1 returning id", [id])).length > 0;
  },

  async createReceipt(projectId, input): Promise<Receipt> {
    return transaction(async (db) => {
      const poRows = await q(
        "select id from purchase_orders where id = $1 and project_id = $2 for update",
        [input.poId, projectId],
        db,
      );
      if (!poRows[0]) throw new StoreError("Purchase order not found", 404);
      const lineRows = await q("select * from po_lines where id = $1 and po_id = $2", [input.lineId, input.poId], db);
      if (!lineRows[0]) throw new StoreError("Line not found on purchase order", 404);
      const receiptRows = await q("select * from receipts where line_id = $1", [input.lineId], db);
      const po = normalizePo({ ...poRows[0], lines: lineRows, receipts: receiptRows });
      const line = po.lines[0];
      const remaining = round2(line.quantity - receivedQtyForLine(po, line.id));
      if (input.quantity > remaining + 1e-6) {
        throw new StoreError(`Only ${remaining} left to receive on this line`, 409);
      }
      const rows = await q(
        `insert into receipts (id, po_id, line_id, quantity, received_at, note)
         values ($1, $2, $3, $4, $5, $6) returning *`,
        [randomUUID(), input.poId, input.lineId, input.quantity, input.receivedAt || todayIso(), input.note],
        db,
      );
      return normalizeReceipt(rows[0]);
    });
  },

  async getReceiptProjectId(receiptId) {
    const rows = await q(
      `select po.project_id from receipts r
       join purchase_orders po on po.id = r.po_id
       where r.id = $1`,
      [receiptId],
    );
    return rows[0] ? String(rows[0].project_id) : null;
  },

  async deleteReceipt(id) {
    return (await q("delete from receipts where id = $1 returning id", [id])).length > 0;
  },

  async listCardPurchases(projectId): Promise<CardPurchase[]> {
    return (
      await q("select * from card_purchases where project_id = $1 order by purchased_at desc, created_at desc", [
        projectId,
      ])
    ).map(normalizeCardPurchase);
  },

  async getCardPurchase(id) {
    const rows = await q("select * from card_purchases where id = $1", [id]);
    return rows[0] ? normalizeCardPurchase(rows[0]) : null;
  },

  async createCardPurchase(projectId, input) {
    const project = await q("select id from projects where id = $1", [projectId]);
    if (!project[0]) throw new StoreError("Project not found", 404);
    const rows = await q(
      `insert into card_purchases (id, project_id, description, vendor, amount, purchased_at)
       values ($1, $2, $3, $4, $5, $6) returning *`,
      [randomUUID(), projectId, input.description, input.vendor, input.amount, input.purchasedAt || todayIso()],
    );
    return normalizeCardPurchase(rows[0]);
  },

  async deleteCardPurchase(id) {
    return (await q("delete from card_purchases where id = $1 returning id", [id])).length > 0;
  },

  async listLaborEntries(projectId): Promise<LaborEntry[]> {
    return (
      await q("select * from labor_entries where project_id = $1 order by worked_on desc, created_at desc", [
        projectId,
      ])
    ).map(normalizeLaborEntry);
  },

  async getLaborEntry(id) {
    const rows = await q("select * from labor_entries where id = $1", [id]);
    return rows[0] ? normalizeLaborEntry(rows[0]) : null;
  },

  async createLaborEntry(projectId, input) {
    const project = await q("select id from projects where id = $1", [projectId]);
    if (!project[0]) throw new StoreError("Project not found", 404);
    const rows = await q(
      `insert into labor_entries (id, project_id, worked_on, worker, description, hours, hourly_rate, amount)
       values ($1, $2, $3, $4, $5, $6, $7, $8) returning *`,
      [
        randomUUID(),
        projectId,
        input.workedOn || todayIso(),
        input.worker,
        input.description,
        input.hours,
        input.hourlyRate,
        round2(input.hours * input.hourlyRate),
      ],
    );
    return normalizeLaborEntry(rows[0]);
  },

  async deleteLaborEntry(id) {
    return (await q("delete from labor_entries where id = $1 returning id", [id])).length > 0;
  },

  async getProjectSummary(projectId) {
    const project = await postgresStore.getProject(projectId);
    return project ? summaryFor(project) : null;
  },

  async listProjectSummaries() {
    const projects = await postgresStore.listProjects();
    return Promise.all(projects.map(summaryFor));
  },
};
