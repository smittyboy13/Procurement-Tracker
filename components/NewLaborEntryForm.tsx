"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { apiRequest, errorMessage } from "@/lib/client-api";
import { LABOR_CODES } from "@/lib/labor-codes";
import { formatMoney, round2, todayIso } from "@/lib/money";

export function NewLaborEntryForm({ projectId }: { projectId: string }) {
  const router = useRouter();
  const [workedOn, setWorkedOn] = useState(todayIso());
  const [worker, setWorker] = useState("");
  const [laborCode, setLaborCode] = useState("");
  const [description, setDescription] = useState("");
  const [hours, setHours] = useState("");
  const [hourlyRate, setHourlyRate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const total = round2((Number(hours) || 0) * (Number(hourlyRate) || 0));

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await apiRequest("POST", `/api/projects/${projectId}/labor`, {
        workedOn,
        worker,
        laborCode,
        description,
        hours: Number(hours),
        hourlyRate: Number(hourlyRate) || 0,
      });
      setWorker("");
      setLaborCode("");
      setDescription("");
      setHours("");
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card form-card" onSubmit={onSubmit}>
      <h2>Log labor</h2>
      <label className="labor-code-field">
        Labor code
        <select
          value={laborCode}
          onChange={(e) => setLaborCode(e.target.value)}
          required
          aria-describedby="labor-code-hint"
        >
          <option value="">Select code…</option>
          {LABOR_CODES.map((item) => (
            <option key={item.code} value={item.code}>
              {item.code} — {item.label}
            </option>
          ))}
        </select>
        <span id="labor-code-hint" className="field-hint">
          Use the RHPS codes shown in the key above.
        </span>
      </label>
      <div className="grid-2">
        <label>
          Date
          <input type="date" value={workedOn} onChange={(e) => setWorkedOn(e.target.value)} required />
        </label>
        <label>
          Worker
          <input value={worker} onChange={(e) => setWorker(e.target.value)} placeholder="Name or crew" />
        </label>
      </div>
      <label>
        Description
        <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Framing, demo, ..." />
      </label>
      <div className="grid-3">
        <label>
          Hours
          <input type="number" min="0" step="0.25" value={hours} onChange={(e) => setHours(e.target.value)} required />
        </label>
        <label>
          Hourly rate ($)
          <input type="number" min="0" step="0.01" value={hourlyRate} onChange={(e) => setHourlyRate(e.target.value)} required />
        </label>
        <div className="preview" aria-live="polite">
          <span className="stat-label">Total</span>
          <span className="stat-value">{formatMoney(total)}</span>
        </div>
      </div>
      {error ? <p className="error">{error}</p> : null}
      <div className="form-actions">
        <button type="submit" className="button" disabled={busy}>
          {busy ? "Adding..." : "Add entry"}
        </button>
      </div>
    </form>
  );
}
