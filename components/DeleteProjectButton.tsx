"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest, errorMessage } from "@/lib/client-api";

export function DeleteProjectButton({ id, name, redirectTo }: { id: string; name: string; redirectTo?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function onDelete() {
    if (!window.confirm(`Delete project "${name}" and all of its purchase orders, card purchases and labor?`)) return;
    setBusy(true);
    try {
      await apiRequest("DELETE", `/api/projects/${id}`);
      if (redirectTo) router.push(redirectTo);
      router.refresh();
    } catch (error) {
      window.alert(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <button type="button" className="button danger small" onClick={onDelete} disabled={busy}>
      {busy ? "Deleting..." : "Delete"}
    </button>
  );
}
