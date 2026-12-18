import { NextResponse } from "next/server";
import { z } from "zod";
import { handle } from "@/lib/api";
import {
  SHARE_COOKIE_NAME,
  shareAccessEnabled,
  shareCookieOptions,
  shareSessionCookieValue,
  verifySharePassword,
} from "@/lib/share-access";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  password: z.string().min(1, "Password is required").max(500),
});

export function POST(request: Request) {
  return handle(async () => {
    if (!shareAccessEnabled()) {
      return NextResponse.json({ error: "Shared access is not enabled on this deployment" }, { status: 404 });
    }
    const { password } = bodySchema.parse(await request.json());
    if (!verifySharePassword(password)) {
      return NextResponse.json({ error: "Incorrect password" }, { status: 401 });
    }
    const response = NextResponse.json({ ok: true });
    response.cookies.set(SHARE_COOKIE_NAME, shareSessionCookieValue(), shareCookieOptions());
    return response;
  });
}