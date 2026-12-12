import { NextResponse } from "next/server";
import { type RouteContext, handle, notFound } from "@/lib/api";
import { getStore } from "@/lib/db";
import { newLaborEntrySchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

type Ctx = RouteContext<{ id: string }>;

export function GET(request: Request, { params }: Ctx) {
  return handle(request, async () => {
    const { id } = await params;
    if (!(await getStore().getProject(id))) return notFound("Project not found");
    return NextResponse.json(await getStore().listLaborEntries(id));
  });
}

export function POST(request: Request, { params }: Ctx) {
  return handle(request, async () => {
    const { id } = await params;
    const input = newLaborEntrySchema.parse(await request.json());
    return NextResponse.json(await getStore().createLaborEntry(id, input), { status: 201 });
  });
}
