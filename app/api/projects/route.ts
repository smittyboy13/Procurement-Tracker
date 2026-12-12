import { NextResponse } from "next/server";
import { handle } from "@/lib/api";
import { getStore } from "@/lib/db";
import { newProjectSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return handle(request, async () => NextResponse.json(await getStore().listProjectSummaries()));
}

export function POST(request: Request) {
  return handle(request, async () => {
    const input = newProjectSchema.parse(await request.json());
    return NextResponse.json(await getStore().createProject(input), { status: 201 });
  });
}
