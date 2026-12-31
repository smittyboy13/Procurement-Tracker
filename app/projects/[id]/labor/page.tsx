import { notFound } from "next/navigation";
import { LaborCodesKey } from "@/components/LaborCodesKey";
import { LaborBudgetBar } from "@/components/LaborBudgetBar";
import { LaborBudgetForm } from "@/components/LaborBudgetForm";
import { LaborEntryList } from "@/components/LaborEntryList";
import { NewLaborEntryForm } from "@/components/NewLaborEntryForm";
import { ProjectHeader } from "@/components/ProjectHeader";
import { formatHours, formatMoney } from "@/lib/money";
import { requireViewer } from "@/lib/auth";
import { getStore } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function LaborPage({ params }: { params: Promise<{ id: string }> }) {
  await requireViewer();
  const { id } = await params;
  const store = getStore();
  const summary = await store.getProjectSummary(id);
  if (!summary) notFound();
  const entries = await store.listLaborEntries(id);

  return (
    <>
      <ProjectHeader id={id} name={summary.project.name} active="labor" />
      <LaborCodesKey />
      <section className="card">
        <div className="grid-3 stats">
          <div className="stat">
            <span className="stat-label">Labor budget</span>
            <span className="stat-value">{formatMoney(summary.laborBudget)}</span>
          </div>
          <div className="stat">
            <span className="stat-label">Spent ({formatHours(summary.laborHours)})</span>
            <span className="stat-value">{formatMoney(summary.laborSpent)}</span>
          </div>
          <div className="stat">
            <span className="stat-label">Remaining</span>
            <span className={`stat-value${summary.laborRemaining < 0 ? " negative" : ""}`}>
              {formatMoney(summary.laborRemaining)}
            </span>
          </div>
        </div>
        <LaborBudgetBar budget={summary.laborBudget} spent={summary.laborSpent} hours={summary.laborHours} />
      </section>

      <div className="grid-2">
        <LaborBudgetForm projectId={id} laborBudget={summary.laborBudget} />
        <NewLaborEntryForm projectId={id} />
      </div>

      <h2>Labor entries</h2>
      <LaborEntryList projectId={id} entries={entries} />
    </>
  );
}
