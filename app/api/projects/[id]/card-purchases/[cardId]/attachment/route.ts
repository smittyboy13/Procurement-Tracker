import { NextResponse } from "next/server";
import { type RouteContext, handle, notFound } from "@/lib/api";
import { getStore } from "@/lib/db";

export const dynamic = "force-dynamic";

export function GET(_request: Request, { params }: RouteContext<{ id: string; cardId: string }>) {
  return handle(async () => {
    const { id, cardId } = await params;
    const file = await getStore().getCardPurchaseAttachment(id, cardId);
    if (!file) return notFound("Attachment not found");
    return new NextResponse(new Uint8Array(file.data), {
      headers: {
        "content-type": file.contentType,
        "content-disposition": `attachment; filename="${file.fileName.replace(/"/g, "")}"`,
        "cache-control": "private, no-store",
      },
    });
  });
}