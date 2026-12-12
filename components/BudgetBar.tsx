import { formatMoney, percent } from "@/lib/money";

type Props = {
  budget: number;
  committed: number;
  received: number;
};

export function BudgetBar({ budget, committed, received }: Props) {
  const over = committed > budget && budget > 0;
  const committedPct = Math.min(100, percent(committed, budget));
  const receivedPct = Math.min(committedPct, percent(received, budget));
  const remaining = budget - committed;
  return (
    <div className="budget-bar">
      <div className="budget-bar-head">
        <span className="label">Materials</span>
        <span className="muted">
          {formatMoney(committed)} of {formatMoney(budget)}
        </span>
      </div>
      <div className={`progress${over ? " over" : ""}`} role="progressbar" aria-valuenow={Math.round(committedPct)} aria-valuemin={0} aria-valuemax={100} aria-label="Materials budget used">
        <span className="progress-placed" style={{ width: `${committedPct}%` }} />
        <span className="progress-received" style={{ width: `${receivedPct}%` }} />
      </div>
      <div className="budget-bar-foot muted">
        <span>{formatMoney(received)} received</span>
        <span className={remaining < 0 ? "negative" : undefined}>
          {remaining < 0 ? `${formatMoney(-remaining)} over` : `${formatMoney(remaining)} left`}
        </span>
      </div>
    </div>
  );
}
