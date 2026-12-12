import { NextResponse } from "next/server";
import { type RouteContext, handle, notFound } from "@/lib/api";
import { getStore } from "@/lib/db";

export const dynamic = "force-dynamic";

type Ctx = RouteContext<{ id: string; poId: string }>;

export function GET(request: Request, { params }: Ctx) {
  return handle(request, async () => {
    const { id, poId } = await params;
    const po = await getStore().getPurchaseOrder(poId);
    return po && po.projectId === id ? NextResponse.json(po) : notFound("Purchase order not found");
  });
}

export function DELETE(request: Request, { params }: Ctx) {
  return handle(request, async () => {
    const { id, poId } = await params;
    const po = await getStore().getPurchaseOrder(poId);
    if (!po || po.projectId !== id) return notFound("Purchase order not found");
    await getStore().deletePurchaseOrder(poId);
    return NextResponse.json({ ok: true });
  });
}
