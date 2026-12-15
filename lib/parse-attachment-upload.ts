import { CARD_ATTACHMENT_MAX_BYTES } from "./card-attachment";

export type ParsedAttachmentUpload = {
  fileName: string;
  contentType: string;
  data: Buffer;
};

export class AttachmentUploadError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "AttachmentUploadError";
  }
}

export async function parseAttachmentUpload(request: Request): Promise<ParsedAttachmentUpload> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("multipart/form-data")) {
    throw new AttachmentUploadError("Send multipart form data with a file field named attachment", 400);
  }
  const form = await request.formData();
  const file = form.get("attachment");
  if (!(file instanceof File) || file.size === 0) {
    throw new AttachmentUploadError("Choose a file to attach", 400);
  }
  if (file.size > CARD_ATTACHMENT_MAX_BYTES) {
    throw new AttachmentUploadError("Attachment is larger than 10 MB", 413);
  }
  return {
    fileName: file.name || "attachment",
    contentType: file.type || "application/octet-stream",
    data: Buffer.from(await file.arrayBuffer()),
  };
}