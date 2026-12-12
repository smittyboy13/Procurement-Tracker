"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import { apiRequest, errorMessage } from "@/lib/client-api";

export function MaterialsBudgetForm({ projectId, budget }: { projectId: string; budget: number }) {
  const router = useRouter();
  const [value, setValue] = useState(String(budget));
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => setValue(String(budget)), [budget]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      await apiRequest("PATCH", `/api/projects/${projectId}`, { budget: value === "" ? 0 : Number(value) });
      setSaved(true);
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="budget-adjust-form" onSubmit={onSubmit}>
      <label>
        Total materials budget ($)
        <input type="number" min="0" step="0.01" value={value} onChange={(e) => setValue(e.target.value)} required />
      </label>
      {error ? <p className="error">{error}</p> : null}
      {saved ? <p className="success">Saved.</p> : null}
      <button type="submit" className="button small" disabled={busy}>
        {busy ? "Saving..." : "Save materials budget"}
      </button>
    </form>
  );
}