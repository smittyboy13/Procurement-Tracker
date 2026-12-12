import { NextResponse } from "next/server";
import { type RouteContext, handle, notFound } from "@/lib/api";
import { getStore } from "@/lib/db";

export const dynamic = "force-dynamic";

export function DELETE(_request: Request, { params }: RouteContext<{ id: string; receiptId: string }>) {
  return handle(async () => {
    const { receiptId } = await params;
    const ok = await getStore().deleteReceipt(receiptId);
    return ok ? NextResponse.json({ ok: true }) : notFound("Receipt not found");
  });
}
