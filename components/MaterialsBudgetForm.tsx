"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import { apiRequest, errorMessage } from "@/lib/client-api";
import { formatMoney } from "@/lib/money";
import { materialsBudgetTotal } from "@/lib/materials-budget";

type Props = {
  projectId: string;
  budget: number;
  materialsTax: number;
};

function parseMoney(value: string): number {
  return value === "" ? 0 : Number(value);
}

export function MaterialsBudgetForm({ projectId, budget, materialsTax }: Props) {
  const router = useRouter();
  const [hardware, setHardware] = useState(String(budget));
  const [tax, setTax] = useState(String(materialsTax));
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setHardware(String(budget));
    setTax(String(materialsTax));
  }, [budget, materialsTax]);

  const previewTotal = materialsBudgetTotal({
    budget: parseMoney(hardware),
    materialsTax: parseMoney(tax),
  });

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      await apiRequest("PATCH", `/api/projects/${projectId}`, {
        budget: parseMoney(hardware),
        materialsTax: parseMoney(tax),
      });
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
        Hardware budget ($)
        <input type="number" min="0" step="0.01" value={hardware} onChange={(e) => setHardware(e.target.value)} required />
      </label>
      <label>
        Materials tax budget ($)
        <input type="number" min="0" step="0.01" value={tax} onChange={(e) => setTax(e.target.value)} required />
      </label>
      <p className="muted budget-total-preview">
        Total materials budget: <strong>{formatMoney(previewTotal)}</strong>
      </p>
      {error ? <p className="error">{error}</p> : null}
      {saved ? <p className="success">Saved.</p> : null}
      <button type="submit" className="button small" disabled={busy}>
        {busy ? "Saving..." : "Save materials budget"}
      </button>
    </form>
  );
}