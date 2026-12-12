import { NextResponse } from "next/server";
import { type RouteContext, handle, notFound } from "@/lib/api";
import { getStore } from "@/lib/db";
import { newCardReceiptSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export function POST(request: Request, { params }: RouteContext<{ id: string; cardId: string }>) {
  return handle(async () => {
    const { id, cardId } = await params;
    const body = newCardReceiptSchema.parse({ ...(await request.json()), cardId });
    const purchases = await getStore().listCardPurchases(id);
    if (!purchases.some((c) => c.id === cardId)) return notFound("Card purchase not found");
    return NextResponse.json(await getStore().createCardReceipt(id, body), { status: 201 });
  });
}