import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { requireIdentity } from "./cursor/identity";

export async function middleware(request: NextRequest) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) {
    return new NextResponse(identity.body, {
      status: identity.status,
      headers: identity.headers,
    });
  }

  if (identity.stage === "preview" && request.method !== "GET" && request.method !== "HEAD") {
    return NextResponse.json({ error: "Preview is read-only" }, { status: 403 });
  }

  const response = NextResponse.next();
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: "/api/:path*",
};