import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { requireIdentity } from "./cursor/identity";

export const runtime = "nodejs";

async function shareAccess() {
  return import("./lib/share-access");
}

async function gateApi(request: NextRequest) {
  const { shareAccessEnabled, validShareCookie, SHARE_COOKIE_NAME } = await shareAccess();
  if (shareAccessEnabled() && validShareCookie(request.cookies.get(SHARE_COOKIE_NAME)?.value)) {
    const response = NextResponse.next();
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }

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

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/api/")) {
    if (pathname === "/api/share/login" && request.method === "POST") {
      return NextResponse.next();
    }
    return gateApi(request);
  }

  const share = await shareAccess();
  if (share.shareAccessEnabled()) {
    if (pathname === "/share") {
      return NextResponse.next();
    }
    const hasShare = share.validShareCookie(request.cookies.get(share.SHARE_COOKIE_NAME)?.value);
    if (!hasShare) {
      const identity = await requireIdentity(request);
      if (!(identity instanceof Response) && identity.verified) {
        return NextResponse.next();
      }
      const login = new URL("/share", request.url);
      if (pathname !== "/") {
        login.searchParams.set("next", pathname);
      }
      return NextResponse.redirect(login);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/api/:path*", "/((?!_next/static|_next/image|favicon.ico).*)"],
};