import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import pg from "pg";
import { cardTotal } from "../card-math";
import { round2, todayIso } from "../money";
import { receivedQtyForCardLine } from "../card-math";
import { receivedQtyForLine } from "../po-math";
import type { CardPurchase, CardReceipt, LaborEntry, Project, PurchaseOrder, Receipt } from "../types";
import {
  normalizeCardPurchase,
  normalizeCardReceipt,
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

const PO_LIST_COLUMNS = `id, project_id, po_number, description, vendor, ordered_at, notes, tax, shipping, created_at,
  attachment_file_name, attachment_content_type`;

async function loadPos(whereSql: string, params: unknown[]): Promise<PurchaseOrder[]> {
  const pos = await q(
    `select ${PO_LIST_COLUMNS} from purchase_orders ${whereSql} order by ordered_at desc, created_at desc`,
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

const CARD_LIST_COLUMNS = `id, project_id, description, vendor, amount, purchased_at, created_at, tax, shipping,
  attachment_file_name, attachment_content_type`;

async function loadCards(whereSql: string, params: unknown[]): Promise<CardPurchase[]> {
  const cards = await q(
    `select ${CARD_LIST_COLUMNS} from card_purchases ${whereSql} order by purchased_at desc, created_at desc`,
    params,
  );
  if (cards.length === 0) return [];
  const ids = cards.map((c) => c.id);
  const [lines, receipts] = await Promise.all([
    q("select * from card_purchase_lines where card_id = any($1) order by position, id", [ids]),
    q("select * from card_receipts where card_id = any($1) order by received_at, created_at", [ids]),
  ]);
  return cards.map((card) =>
    normalizeCardPurchase({
      ...card,
      lines: lines.filter((l) => l.card_id === card.id),
      receipts: receipts.filter((r) => r.card_id === card.id),
    }),
  );
}

async function summaryFor(project: Project) {
  const [pos, cards, labor] = await Promise.all([
    loadPos("where project_id = $1", [project.id]),
    loadCards("where project_id = $1", [project.id]),
    q("select * from labor_entries where project_id = $1", [project.id]),
  ]);
  return buildProjectSummary(project, pos, cards, labor.map(normalizeLaborEntry));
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
      "insert into projects (id, name, budget, materials_tax, labor_budget) values ($1, $2, $3, $4, $5) returning *",
      [randomUUID(), input.name, input.budget, input.materialsTax, input.laborBudget],
    );
    return normalizeProject(rows[0]);
  },

  async updateProject(id, patch) {
    const rows = await q(
      `update projects set
         name = coalesce($2, name),
         budget = coalesce($3, budget),
         materials_tax = coalesce($4, materials_tax),
         labor_budget = coalesce($5, labor_budget)
       where id = $1 returning *`,
      [id, patch.name ?? null, patch.budget ?? null, patch.materialsTax ?? null, patch.laborBudget ?? null],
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
        `insert into purchase_orders (id, project_id, po_number, description, vendor, ordered_at, notes, tax, shipping)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          poId,
          projectId,
          input.poNumber,
          input.description,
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

  async getPurchaseOrderAttachment(projectId, poId) {
    const rows = await q(
      `select attachment_file_name, attachment_content_type, attachment_data
       from purchase_orders where id = $1 and project_id = $2`,
      [poId, projectId],
    );
    const row = rows[0];
    if (!row?.attachment_data || !row.attachment_file_name) return null;
    const data = row.attachment_data as Buffer;
    return {
      fileName: String(row.attachment_file_name),
      contentType: String(row.attachment_content_type || "application/octet-stream"),
      data: Buffer.isBuffer(data) ? data : Buffer.from(data),
    };
  },

  async setPurchaseOrderAttachment(projectId, poId, attachment) {
    const rows = await q(
      `update purchase_orders set
         attachment_file_name = $3,
         attachment_content_type = $4,
         attachment_data = $5
       where id = $1 and project_id = $2
       returning id`,
      [poId, projectId, attachment.fileName, attachment.contentType, attachment.data],
    );
    if (!rows[0]) return null;
    return (await loadPos("where id = $1", [poId]))[0] ?? null;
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

  async deleteReceipt(projectId, id) {
    return (
      await q(
        `delete from receipts r
         using purchase_orders po
         where r.id = $1 and r.po_id = po.id and po.project_id = $2
         returning r.id`,
        [id, projectId],
      )
    ).length > 0;
  },

  listCardPurchases: (projectId) => loadCards("where project_id = $1", [projectId]),

  async createCardPurchase(projectId, input, attachment) {
    const cardId = await transaction(async (db) => {
      const project = await q("select id from projects where id = $1", [projectId], db);
      if (!project[0]) throw new StoreError("Project not found", 404);
      const id = randomUUID();
      const amount = cardTotal({
        lines: input.lines.map((l, i) => ({ id: String(i), ...l })),
        tax: input.tax,
        shipping: input.shipping,
      });
      await q(
        `insert into card_purchases (
           id, project_id, description, vendor, amount, purchased_at, tax, shipping,
           attachment_file_name, attachment_content_type, attachment_data
         )
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [
          id,
          projectId,
          input.description,
          input.vendor,
          amount,
          input.purchasedAt || todayIso(),
          input.tax,
          input.shipping,
          attachment?.fileName ?? "",
          attachment?.contentType ?? "",
          attachment?.data ?? null,
        ],
        db,
      );
      for (const [position, line] of input.lines.entries()) {
        await q(
          `insert into card_purchase_lines (id, card_id, position, description, quantity, unit_price)
           values ($1, $2, $3, $4, $5, $6)`,
          [randomUUID(), id, position, line.description, line.quantity, line.unitPrice],
          db,
        );
      }
      return id;
    });
    return (await loadCards("where id = $1", [cardId]))[0];
  },

  async getCardPurchaseAttachment(projectId, cardId) {
    const rows = await q(
      `select attachment_file_name, attachment_content_type, attachment_data
       from card_purchases where id = $1 and project_id = $2`,
      [cardId, projectId],
    );
    const row = rows[0];
    if (!row?.attachment_data || !row.attachment_file_name) return null;
    const data = row.attachment_data as Buffer;
    return {
      fileName: String(row.attachment_file_name),
      contentType: String(row.attachment_content_type || "application/octet-stream"),
      data: Buffer.isBuffer(data) ? data : Buffer.from(data),
    };
  },

  async setCardPurchaseAttachment(projectId, cardId, attachment) {
    const rows = await q(
      `update card_purchases set
         attachment_file_name = $3,
         attachment_content_type = $4,
         attachment_data = $5
       where id = $1 and project_id = $2
       returning id`,
      [cardId, projectId, attachment.fileName, attachment.contentType, attachment.data],
    );
    if (!rows[0]) return null;
    return (await loadCards("where id = $1", [cardId]))[0] ?? null;
  },

  async deleteCardPurchase(projectId, id) {
    return (
      await q("delete from card_purchases where id = $1 and project_id = $2 returning id", [id, projectId])
    ).length > 0;
  },

  async createCardReceipt(projectId, input): Promise<CardReceipt> {
    return transaction(async (db) => {
      const cardRows = await q(
        "select id from card_purchases where id = $1 and project_id = $2 for update",
        [input.cardId, projectId],
        db,
      );
      if (!cardRows[0]) throw new StoreError("Card purchase not found", 404);
      const lineRows = await q("select * from card_purchase_lines where id = $1 and card_id = $2", [
        input.lineId,
        input.cardId,
      ], db);
      if (!lineRows[0]) throw new StoreError("Line not found on card purchase", 404);
      const receiptRows = await q("select * from card_receipts where line_id = $1", [input.lineId], db);
      const card = normalizeCardPurchase({
        ...cardRows[0],
        lines: lineRows,
        receipts: receiptRows,
      });
      const line = card.lines[0];
      const remaining = round2(line.quantity - receivedQtyForCardLine(card, line.id));
      if (input.quantity > remaining + 1e-6) {
        throw new StoreError(`Only ${remaining} left to receive on this line`, 409);
      }
      const rows = await q(
        `insert into card_receipts (id, card_id, line_id, quantity, received_at, note)
         values ($1, $2, $3, $4, $5, $6) returning *`,
        [randomUUID(), input.cardId, input.lineId, input.quantity, input.receivedAt || todayIso(), input.note],
        db,
      );
      return normalizeCardReceipt(rows[0]);
    });
  },

  async deleteCardReceipt(projectId, cardId, receiptId) {
    return (
      await q(
        `delete from card_receipts r
         using card_purchases cp
         where r.id = $1 and r.card_id = cp.id and cp.project_id = $2 and r.card_id = $3
         returning r.id`,
        [receiptId, projectId, cardId],
      )
    ).length > 0;
  },

  async listLaborEntries(projectId): Promise<LaborEntry[]> {
    return (
      await q("select * from labor_entries where project_id = $1 order by worked_on desc, created_at desc", [
        projectId,
      ])
    ).map(normalizeLaborEntry);
  },

  async createLaborEntry(projectId, input) {
    const project = await q("select id from projects where id = $1", [projectId]);
    if (!project[0]) throw new StoreError("Project not found", 404);
    const rows = await q(
      `insert into labor_entries (id, project_id, worked_on, worker, labor_code, description, hours, hourly_rate, amount)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9) returning *`,
      [
        randomUUID(),
        projectId,
        input.workedOn || todayIso(),
        input.worker,
        input.laborCode,
        input.description,
        input.hours,
        input.hourlyRate,
        round2(input.hours * input.hourlyRate),
      ],
    );
    return normalizeLaborEntry(rows[0]);
  },

  async deleteLaborEntry(projectId, id) {
    return (
      await q("delete from labor_entries where id = $1 and project_id = $2 returning id", [id, projectId])
    ).length > 0;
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
