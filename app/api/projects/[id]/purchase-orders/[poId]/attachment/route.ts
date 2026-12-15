import { NextResponse } from "next/server";
import { type RouteContext, handle, notFound } from "@/lib/api";
import { attachmentDownloadResponse } from "@/lib/attachment-response";
import { getStore } from "@/lib/db";
import { AttachmentUploadError, parseAttachmentUpload } from "@/lib/parse-attachment-upload";

export const dynamic = "force-dynamic";

export function GET(_request: Request, { params }: RouteContext<{ id: string; poId: string }>) {
  return handle(async () => {
    const { id, poId } = await params;
    const file = await getStore().getPurchaseOrderAttachment(id, poId);
    if (!file) return notFound("Attachment not found");
    return attachmentDownloadResponse(file);
  });
}

export function POST(request: Request, { params }: RouteContext<{ id: string; poId: string }>) {
  return handle(async () => {
    const { id, poId } = await params;
    let upload;
    try {
      upload = await parseAttachmentUpload(request);
    } catch (e) {
      if (e instanceof AttachmentUploadError) {
        return NextResponse.json({ error: e.message }, { status: e.status });
      }
      throw e;
    }
    const updated = await getStore().setPurchaseOrderAttachment(id, poId, upload);
    if (!updated) return notFound("Purchase order not found");
    return NextResponse.json(updated);
  });
}