import { z } from "zod";

export const parsedPoSchema = z.object({
  poNumber: z.string().optional().default(""),
  vendor: z.string().optional().default(""),
  orderedAt: z.string().optional().default(""),
  tax: z.coerce.number().optional().default(0),
  shipping: z.coerce.number().optional().default(0),
  lines: z
    .array(
      z.object({
        description: z.string().default(""),
        quantity: z.coerce.number().default(1),
        unitPrice: z.coerce.number().default(0),
      }),
    )
    .default([]),
});

export type ParsedPo = z.infer<typeof parsedPoSchema>;

const MONEY = "\\$?\\s*([\\d,]+(?:\\.\\d{1,4})?)";

function toNumber(value: string | undefined): number {
  if (!value) return 0;
  const n = Number(value.replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
}

export function heuristicParse(text: string): ParsedPo {
  const rows = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const poNumber =
    text.match(/(?:purchase\s*order|p\.?o\.?)\s*(?:#|no\.?|number)?\s*[:#]?\s*([A-Z0-9][A-Z0-9-]{2,})/i)?.[1] ?? "";
  const dateMatch = text.match(/\b(\d{4}-\d{2}-\d{2})\b/) ?? text.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/);
  let orderedAt = "";
  if (dateMatch) {
    orderedAt =
      dateMatch.length === 2
        ? dateMatch[1]
        : `${dateMatch[3]}-${dateMatch[1].padStart(2, "0")}-${dateMatch[2].padStart(2, "0")}`;
  }
  const vendor = text.match(/(?:vendor|supplier|from)\s*[:\-]\s*(.+)/i)?.[1]?.trim() ?? "";
  const tax = toNumber(text.match(new RegExp(`\\b(?:sales\\s*)?tax\\b[^\\d\\n]*${MONEY}`, "i"))?.[1]);
  const shipping = toNumber(
    text.match(new RegExp(`\\b(?:shipping|freight|delivery)\\b[^\\d\\n]*${MONEY}`, "i"))?.[1],
  );

  const lines: ParsedPo["lines"] = [];
  const lineRe = new RegExp(`^(.*?[A-Za-z].*?)\\s+(\\d+(?:\\.\\d+)?)\\s+${MONEY}\\s+${MONEY}$`);
  for (const row of rows) {
    const m = row.match(lineRe);
    if (m) {
      lines.push({ description: m[1].trim(), quantity: Number(m[2]), unitPrice: toNumber(m[3]) });
    }
  }
  return { poNumber, vendor, orderedAt, tax, shipping, lines };
}

export async function aiParse(text: string, apiKey: string): Promise<ParsedPo> {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            'Extract a purchase order from the document text. Reply with JSON only: {"poNumber": string, "vendor": string, "orderedAt": "YYYY-MM-DD" or "", "tax": number, "shipping": number, "lines": [{"description": string, "quantity": number, "unitPrice": number}]}. unitPrice is per unit, excluding tax and shipping.',
        },
        { role: "user", content: text.slice(0, 24000) },
      ],
    }),
  });
  if (!response.ok) throw new Error(`OpenAI request failed (${response.status})`);
  const body = (await response.json()) as { choices?: { message?: { content?: string } }[] };
  const content = body.choices?.[0]?.message?.content ?? "{}";
  return parsedPoSchema.parse(JSON.parse(content));
}
