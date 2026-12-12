import { NextResponse } from "next/server";
import { type RouteContext, handle, notFound } from "@/lib/api";
import { getStore } from "@/lib/db";
import { updateProjectSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

type Ctx = RouteContext<{ id: string }>;

export function GET(request: Request, { params }: Ctx) {
  return handle(request, async () => {
    const { id } = await params;
    const summary = await getStore().getProjectSummary(id);
    return summary ? NextResponse.json(summary) : notFound("Project not found");
  });
}

export function PATCH(request: Request, { params }: Ctx) {
  return handle(request, async () => {
    const { id } = await params;
    const patch = updateProjectSchema.parse(await request.json());
    const project = await getStore().updateProject(id, patch);
    return project ? NextResponse.json(project) : notFound("Project not found");
  });
}

export function DELETE(request: Request, { params }: Ctx) {
  return handle(request, async () => {
    const { id } = await params;
    const ok = await getStore().deleteProject(id);
    return ok ? NextResponse.json({ ok: true }) : notFound("Project not found");
  });
}
