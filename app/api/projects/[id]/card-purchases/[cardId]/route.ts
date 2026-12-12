import { NextResponse } from "next/server";
import { type RouteContext, handle, notFound } from "@/lib/api";
import { getStore } from "@/lib/db";

export const dynamic = "force-dynamic";

export function DELETE(_request: Request, { params }: RouteContext<{ id: string; cardId: string }>) {
  return handle(async () => {
    const { id, cardId } = await params;
    const purchase = await getStore().getCardPurchase(cardId);
    if (!purchase || purchase.projectId !== id) return notFound("Card purchase not found");
    await getStore().deleteCardPurchase(cardId);
    return NextResponse.json({ ok: true });
  });
}
