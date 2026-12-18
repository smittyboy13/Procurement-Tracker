import { cookies, headers } from "next/headers";
import { unauthorized } from "next/navigation";
import { requireIdentity, type VerifiedIdentity } from "@/cursor/identity";
import { shareGuestIdentity } from "./share-identity";
import { SHARE_COOKIE_NAME, shareAccessEnabled, validShareCookie } from "./share-access";

export async function requireViewer(): Promise<VerifiedIdentity> {
  const h = await headers();
  const identity = await requireIdentity(h);
  if (!(identity instanceof Response)) {
    return identity;
  }

  if (shareAccessEnabled()) {
    const jar = await cookies();
    if (validShareCookie(jar.get(SHARE_COOKIE_NAME)?.value)) {
      return shareGuestIdentity();
    }
  }

  unauthorized();
}