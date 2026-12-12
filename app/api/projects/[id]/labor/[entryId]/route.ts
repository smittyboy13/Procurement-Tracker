import { NextResponse } from "next/server";
import { type RouteContext, handle, notFound } from "@/lib/api";
import { getStore } from "@/lib/db";

export const dynamic = "force-dynamic";

export function DELETE(_request: Request, { params }: RouteContext<{ id: string; entryId: string }>) {
  return handle(async () => {
    const { id, entryId } = await params;
    const entry = await getStore().getLaborEntry(entryId);
    if (!entry || entry.projectId !== id) return notFound("Labor entry not found");
    await getStore().deleteLaborEntry(entryId);
    return NextResponse.json({ ok: true });
  });
}
