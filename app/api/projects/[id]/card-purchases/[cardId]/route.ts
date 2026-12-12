import { NextResponse } from "next/server";
import { type RouteContext, handle, notFound } from "@/lib/api";
import { getStore } from "@/lib/db";

export const dynamic = "force-dynamic";

export function DELETE(request: Request, { params }: RouteContext<{ id: string; cardId: string }>) {
  return handle(request, async () => {
    const { id, cardId } = await params;
    const ok = await getStore().deleteCardPurchase(id, cardId);
    return ok ? NextResponse.json({ ok: true }) : notFound("Card purchase not found");
  });
}
