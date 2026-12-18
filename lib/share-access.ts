import { createHmac, timingSafeEqual } from "crypto";
import "server-only";

export const SHARE_COOKIE_NAME = "pt_share";

/** Shared-link password mode: only when hosted outside Cursor/Grok Build. */
export function sharePasswordConfigured(): boolean {
  const value = process.env.SHARE_ACCESS_PASSWORD?.trim();
  return Boolean(value);
}

export function isCursorHostedApp(): boolean {
  return Boolean(process.env.CURSOR_APP_ID?.trim());
}

export function shareAccessEnabled(): boolean {
  return sharePasswordConfigured() && !isCursorHostedApp();
}

export function shareSessionCookieValue(): string {
  const secret = process.env.SHARE_ACCESS_PASSWORD?.trim();
  if (!secret) return "";
  return createHmac("sha256", secret).update("procurement-tracker-share-v1").digest("base64url");
}

export function validShareCookie(value: string | undefined | null): boolean {
  if (!shareAccessEnabled() || !value) return false;
  const expected = shareSessionCookieValue();
  if (!expected) return false;
  try {
    const a = Buffer.from(value);
    const b = Buffer.from(expected);
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function verifySharePassword(attempt: string): boolean {
  const expected = process.env.SHARE_ACCESS_PASSWORD?.trim();
  if (!expected || !shareAccessEnabled()) return false;
  try {
    const a = Buffer.from(attempt);
    const b = Buffer.from(expected);
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function shareCookieOptions(maxAgeSeconds = 60 * 60 * 24 * 30) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSeconds,
  };
}