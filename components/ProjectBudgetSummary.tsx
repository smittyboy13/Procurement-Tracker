import Link from "next/link";
import { formatMoney } from "@/lib/money";
import type { ProjectSummary } from "@/lib/types";
import { BudgetBar } from "./BudgetBar";
import { LaborBudgetBar } from "./LaborBudgetBar";

type Props = {
  summary: ProjectSummary;
  laborHref?: string;
};

export function ProjectBudgetSummary({ summary, laborHref }: Props) {
  return (
    <div className="budget-summary">
      <div className="grid-3 stats">
        <div className="stat">
          <span className="stat-label">Hardware budget</span>
          <span className="stat-value">{formatMoney(summary.budget)}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Materials tax</span>
          <span className="stat-value">{formatMoney(summary.materialsTax)}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Total materials budget</span>
          <span className="stat-value">{formatMoney(summary.materialsBudgetTotal)}</span>
        </div>
      </div>
      <div className="grid-3 stats">
        <div className="stat">
          <span className="stat-label">Placed (POs + card)</span>
          <span className="stat-value">{formatMoney(summary.committed)}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Received</span>
          <span className="stat-value">{formatMoney(summary.receivedValue)}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Materials remaining</span>
          <span className={`stat-value${summary.remaining < 0 ? " negative" : ""}`}>{formatMoney(summary.remaining)}</span>
        </div>
      </div>
      <BudgetBar
        budget={summary.materialsBudgetTotal}
        committed={summary.committed}
        received={summary.receivedValue}
      />

      <div className="grid-3 stats">
        <div className="stat">
          <span className="stat-label">Labor budget</span>
          <span className="stat-value">{formatMoney(summary.laborBudget)}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Labor spent</span>
          <span className="stat-value">{formatMoney(summary.laborSpent)}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Labor remaining</span>
          <span className={`stat-value${summary.laborRemaining < 0 ? " negative" : ""}`}>
            {formatMoney(summary.laborRemaining)}
          </span>
        </div>
      </div>
      <LaborBudgetBar budget={summary.laborBudget} spent={summary.laborSpent} hours={summary.laborHours} />
      {laborHref ? (
        <p className="summary-link">
          <Link href={laborHref}>Manage labor budget and hours &rarr;</Link>
        </p>
      ) : null}
    </div>
  );
}
