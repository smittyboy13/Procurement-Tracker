import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { requireIdentity } from "@/cursor/identity";
import { StoreError } from "./db";

export type RouteContext<P extends Record<string, string>> = { params: Promise<P> };

const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export async function handle(request: Request, fn: () => Promise<Response>): Promise<Response> {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  if (identity.stage === "preview" && MUTATING.has(request.method)) {
    return NextResponse.json({ error: "forbidden", reason: "preview_read_only" }, { status: 403 });
  }

  try {
    return await fn();
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { error: error.issues[0]?.message ?? "Invalid input", issues: error.issues },
        { status: 400 },
      );
    }
    if (error instanceof StoreError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }
    console.error(error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export const notFound = (what = "Not found") => NextResponse.json({ error: what }, { status: 404 });
