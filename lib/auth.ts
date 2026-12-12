import { headers } from "next/headers";
import { unauthorized } from "next/navigation";
import { requireIdentity, type VerifiedIdentity } from "@/cursor/identity";

export async function requireViewer(): Promise<VerifiedIdentity> {
  const h = await headers();
  const identity = await requireIdentity(h);
  if (identity instanceof Response) {
    unauthorized();
  }
  return identity;
}