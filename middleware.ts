import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { requireIdentity } from "./cursor/identity";

export const config = {
  matcher: "/api/:path*",
};

export async function middleware(request: NextRequest) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;

  if (
    identity.stage === "preview" &&
    request.method !== "GET" &&
    request.method !== "HEAD"
  ) {
    return NextResponse.json(
      { error: "Changes are disabled in preview; open the live app to edit." },
      { status: 403, headers: { "cache-control": "private, no-store" } },
    );
  }

  const response = NextResponse.next();
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}