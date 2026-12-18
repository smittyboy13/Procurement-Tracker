import type { VerifiedIdentity } from "@/cursor/identity";

/** Synthetic viewer for password-based shared access (external hosting only). */
export function shareGuestIdentity(): VerifiedIdentity {
  const now = Date.now();
  return {
    verified: true,
    kind: "person",
    simulated: true,
    token: "",
    sub: "share:guest",
    email: "",
    emailVerified: false,
    name: "Shared viewer",
    userId: 0,
    appVisibility: "private",
    idp: { provider: "cursor", sub: "share:guest" },
    stage: "production",
    expiresAt: new Date(now + 86400000),
    claims: {},
  };
}