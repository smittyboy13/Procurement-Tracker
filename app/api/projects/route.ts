import { NextResponse } from "next/server";
import { handle } from "@/lib/api";
import { getStore } from "@/lib/db";
import { newProjectSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export function GET() {
  return handle(async () => NextResponse.json(await getStore().listProjectSummaries()));
}

export function POST(request: Request) {
  return handle(async () => {
    const input = newProjectSchema.parse(await request.json());
    return NextResponse.json(await getStore().createProject(input), { status: 201 });
  });
}
