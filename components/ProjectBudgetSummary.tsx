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
          <span className="stat-label">Hardware placed</span>
          <span className="stat-value">{formatMoney(summary.hardwareCommitted)}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Tax placed (PO + card)</span>
          <span className="stat-value">{formatMoney(summary.taxCommitted)}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Line items received</span>
          <span className="stat-value">{formatMoney(summary.receivedValue)}</span>
        </div>
      </div>
      <BudgetBar
        label="Hardware"
        budget={summary.budget}
        committed={summary.hardwareCommitted}
        received={summary.receivedValue}
        ariaLabel="Hardware budget used"
      />
      <BudgetBar
        label="Tax"
        budget={summary.materialsTax}
        committed={summary.taxCommitted}
        progressClassName="tax"
        ariaLabel="Materials tax budget used"
        showReceived={false}
      />
      <p className="budget-total-line muted">
        Total placed {formatMoney(summary.committed)} · Materials remaining{" "}
        <span className={summary.remaining < 0 ? "negative" : undefined}>{formatMoney(summary.remaining)}</span>
      </p>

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
