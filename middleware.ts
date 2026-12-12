import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { requireIdentity } from "./cursor/identity";

const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export async function middleware(request: NextRequest) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;

  if (identity.stage === "preview" && MUTATING.has(request.method)) {
    return new Response(JSON.stringify({ error: "forbidden", reason: "preview_read_only" }), {
      status: 403,
      headers: { "content-type": "application/json", "cache-control": "private, no-store" },
    });
  }

  const response = NextResponse.next();
  response.headers.set("cache-control", "private, no-store");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};