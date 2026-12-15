import { CARD_ATTACHMENT_MAX_BYTES } from "./card-attachment";
import { newCardPurchaseSchema } from "./validation";
import type { NewCardPurchaseInput } from "./types";

export type ParsedCardPurchaseBody = {
  input: NewCardPurchaseInput;
  attachment: { fileName: string; contentType: string; data: Buffer } | null;
};

export async function parseCardPurchaseBody(request: Request): Promise<ParsedCardPurchaseBody> {
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("multipart/form-data")) {
    const form = await request.formData();
    const payload = form.get("payload");
    if (typeof payload !== "string" || !payload.trim()) {
      throw new ParseCardBodyError("Missing purchase payload", 400);
    }
    const input = newCardPurchaseSchema.parse(JSON.parse(payload));
    const file = form.get("attachment");
    if (!(file instanceof File) || file.size === 0) {
      return { input, attachment: null };
    }
    if (file.size > CARD_ATTACHMENT_MAX_BYTES) {
      throw new ParseCardBodyError("Attachment is larger than 10 MB", 413);
    }
    return {
      input,
      attachment: {
        fileName: file.name || "attachment",
        contentType: file.type || "application/octet-stream",
        data: Buffer.from(await file.arrayBuffer()),
      },
    };
  }
  const input = newCardPurchaseSchema.parse(await request.json());
  return { input, attachment: null };
}

export class ParseCardBodyError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ParseCardBodyError";
  }
}