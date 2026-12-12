import { NextResponse } from "next/server";
import { type RouteContext, handle, notFound } from "@/lib/api";
import { getStore } from "@/lib/db";

export const dynamic = "force-dynamic";

export function DELETE(request: Request, { params }: RouteContext<{ id: string; receiptId: string }>) {
  return handle(request, async () => {
    const { id, receiptId } = await params;
    const ok = await getStore().deleteReceipt(id, receiptId);
    return ok ? NextResponse.json({ ok: true }) : notFound("Receipt not found");
  });
}
