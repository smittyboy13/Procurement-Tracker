"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { apiRequest, errorMessage } from "@/lib/client-api";

export function NewProjectForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [budget, setBudget] = useState("");
  const [materialsTax, setMaterialsTax] = useState("");
  const [laborBudget, setLaborBudget] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await apiRequest("POST", "/api/projects", {
        name,
        budget: budget === "" ? 0 : Number(budget),
        materialsTax: materialsTax === "" ? 0 : Number(materialsTax),
        laborBudget: laborBudget === "" ? 0 : Number(laborBudget),
      });
      setName("");
      setBudget("");
      setMaterialsTax("");
      setLaborBudget("");
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card form-card" onSubmit={onSubmit}>
      <h2>New project</h2>
      <div className="grid-2">
        <label>
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Kitchen remodel" required />
        </label>
        <label>
          Labor budget ($)
          <input type="number" min="0" step="0.01" value={laborBudget} onChange={(e) => setLaborBudget(e.target.value)} placeholder="0.00" />
        </label>
      </div>
      <div className="grid-2">
        <label>
          Hardware budget ($)
          <input type="number" min="0" step="0.01" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="0.00" />
        </label>
        <label>
          Materials tax budget ($)
          <input type="number" min="0" step="0.01" value={materialsTax} onChange={(e) => setMaterialsTax(e.target.value)} placeholder="0.00" />
        </label>
      </div>
      {error ? <p className="error">{error}</p> : null}
      <div className="form-actions">
        <button type="submit" className="button" disabled={busy}>
          {busy ? "Creating..." : "Create project"}
        </button>
      </div>
    </form>
  );
}
