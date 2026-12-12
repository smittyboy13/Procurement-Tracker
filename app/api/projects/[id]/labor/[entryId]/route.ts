import { NextResponse } from "next/server";
import { type RouteContext, handle, notFound } from "@/lib/api";
import { getStore } from "@/lib/db";

export const dynamic = "force-dynamic";

export function DELETE(request: Request, { params }: RouteContext<{ id: string; entryId: string }>) {
  return handle(request, async () => {
    const { id, entryId } = await params;
    const ok = await getStore().deleteLaborEntry(id, entryId);
    return ok ? NextResponse.json({ ok: true }) : notFound("Labor entry not found");
  });
}
