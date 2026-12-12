import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { StoreError } from "./db";

export type RouteContext<P extends Record<string, string>> = { params: Promise<P> };

export function jsonPrivate(body: unknown, init?: ResponseInit): Response {
  const headers = new Headers(init?.headers);
  headers.set("Cache-Control", "private, no-store");
  return Response.json(body, { ...init, headers });
}

export async function handle(fn: () => Promise<Response>): Promise<Response> {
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
