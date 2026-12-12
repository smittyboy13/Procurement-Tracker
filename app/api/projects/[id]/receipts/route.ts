import { NextResponse } from "next/server";
import { type RouteContext, handle } from "@/lib/api";
import { getStore } from "@/lib/db";
import { newReceiptSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export function POST(request: Request, { params }: RouteContext<{ id: string }>) {
  return handle(request, async () => {
    const { id } = await params;
    const input = newReceiptSchema.parse(await request.json());
    return NextResponse.json(await getStore().createReceipt(id, input), { status: 201 });
  });
}
