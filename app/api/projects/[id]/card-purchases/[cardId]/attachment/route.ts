import { NextResponse } from "next/server";
import { type RouteContext, handle, notFound } from "@/lib/api";
import { attachmentDownloadResponse } from "@/lib/attachment-response";
import { getStore } from "@/lib/db";
import { AttachmentUploadError, parseAttachmentUpload } from "@/lib/parse-attachment-upload";

export const dynamic = "force-dynamic";

export function GET(_request: Request, { params }: RouteContext<{ id: string; cardId: string }>) {
  return handle(async () => {
    const { id, cardId } = await params;
    const file = await getStore().getCardPurchaseAttachment(id, cardId);
    if (!file) return notFound("Attachment not found");
    return attachmentDownloadResponse(file);
  });
}

export function POST(request: Request, { params }: RouteContext<{ id: string; cardId: string }>) {
  return handle(async () => {
    const { id, cardId } = await params;
    let upload;
    try {
      upload = await parseAttachmentUpload(request);
    } catch (e) {
      if (e instanceof AttachmentUploadError) {
        return NextResponse.json({ error: e.message }, { status: e.status });
      }
      throw e;
    }
    const updated = await getStore().setCardPurchaseAttachment(id, cardId, upload);
    if (!updated) return notFound("Card purchase not found");
    return NextResponse.json(updated);
  });
}