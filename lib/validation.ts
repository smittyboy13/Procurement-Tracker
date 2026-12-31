import { z } from "zod";
import { LABOR_CODE_VALUES } from "./labor-codes";

const money = z.coerce.number().finite().min(0);
const optionalDate = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
  .or(z.literal(""))
  .optional()
  .default("");

export const newProjectSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(200),
  budget: money.default(0),
  materialsTax: money.default(0),
  laborBudget: money.default(0),
});

export const updateProjectSchema = z
  .object({
    name: z.string().trim().min(1).max(200),
    budget: money,
    materialsTax: money,
    laborBudget: money,
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, "Nothing to update");

export const poLineSchema = z.object({
  description: z.string().trim().min(1, "Line description is required").max(500),
  quantity: z.coerce.number().finite().positive("Quantity must be greater than 0"),
  unitPrice: money,
});

export const newPoSchema = z.object({
  poNumber: z.string().trim().min(1, "PO number is required").max(100),
  description: z.string().trim().max(300).optional().default(""),
  vendor: z.string().trim().min(1, "Vendor is required").max(200),
  orderedAt: optionalDate,
  notes: z.string().trim().max(2000).optional().default(""),
  tax: money.optional().default(0),
  shipping: money.optional().default(0),
  lines: z.array(poLineSchema).min(1, "Add at least one line"),
});

export const newReceiptSchema = z.object({
  poId: z.string().min(1, "Choose a purchase order"),
  lineId: z.string().min(1, "Choose a line"),
  quantity: z.coerce.number().finite().positive("Quantity must be greater than 0"),
  receivedAt: optionalDate,
  note: z.string().trim().max(500).optional().default(""),
});

export const newCardPurchaseSchema = z.object({
  description: z.string().trim().min(1, "Description is required").max(500),
  vendor: z.string().trim().max(200).optional().default(""),
  purchasedAt: optionalDate,
  tax: money.optional().default(0),
  shipping: money.optional().default(0),
  lines: z.array(poLineSchema).min(1, "Add at least one line").max(100),
});

export const newCardReceiptSchema = z.object({
  cardId: z.string().min(1, "Choose a card purchase"),
  lineId: z.string().min(1, "Choose a line"),
  quantity: z.coerce.number().finite().positive("Quantity must be greater than 0"),
  receivedAt: optionalDate,
  note: z.string().trim().max(500).optional().default(""),
});

export const newLaborEntrySchema = z.object({
  workedOn: optionalDate,
  worker: z.string().trim().max(200).optional().default(""),
  laborCode: z.enum(LABOR_CODE_VALUES, { required_error: "Labor code is required" }),
  description: z.string().trim().max(500).optional().default(""),
  hours: z.coerce.number().finite().positive("Hours must be greater than 0").max(10000),
  hourlyRate: money,
});
