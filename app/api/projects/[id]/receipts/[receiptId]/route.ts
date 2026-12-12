import { NextResponse } from "next/server";
import { type RouteContext, handle, notFound } from "@/lib/api";
import { getStore } from "@/lib/db";

export const dynamic = "force-dynamic";

export function DELETE(_request: Request, { params }: RouteContext<{ id: string; receiptId: string }>) {
  return handle(async () => {
    const { id, receiptId } = await params;
    const projectId = await getStore().getReceiptProjectId(receiptId);
    if (!projectId || projectId !== id) return notFound("Receipt not found");
    await getStore().deleteReceipt(receiptId);
    return NextResponse.json({ ok: true });
  });
}
