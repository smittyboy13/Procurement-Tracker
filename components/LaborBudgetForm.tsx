"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import { apiRequest, errorMessage } from "@/lib/client-api";

export function LaborBudgetForm({ projectId, laborBudget }: { projectId: string; laborBudget: number }) {
  const router = useRouter();
  const [value, setValue] = useState(String(laborBudget));
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => setValue(String(laborBudget)), [laborBudget]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      await apiRequest("PATCH", `/api/projects/${projectId}`, { laborBudget: value === "" ? 0 : Number(value) });
      setSaved(true);
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card form-card" onSubmit={onSubmit}>
      <h2>Labor budget</h2>
      <label>
        Total labor budget ($)
        <input type="number" min="0" step="0.01" value={value} onChange={(e) => setValue(e.target.value)} required />
      </label>
      {error ? <p className="error">{error}</p> : null}
      {saved ? <p className="success">Saved.</p> : null}
      <div className="form-actions">
        <button type="submit" className="button" disabled={busy}>
          {busy ? "Saving..." : "Save budget"}
        </button>
      </div>
    </form>
  );
}
