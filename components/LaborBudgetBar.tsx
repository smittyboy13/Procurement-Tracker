import { formatHours, formatMoney, percent } from "@/lib/money";

type Props = {
  budget: number;
  spent: number;
  hours: number;
};

export function LaborBudgetBar({ budget, spent, hours }: Props) {
  const over = spent > budget && budget > 0;
  const pct = Math.min(100, percent(spent, budget));
  const remaining = budget - spent;
  return (
    <div className="budget-bar">
      <div className="budget-bar-head">
        <span className="label">Labor</span>
        <span className="muted">
          {formatMoney(spent)} of {formatMoney(budget)}
        </span>
      </div>
      <div className={`progress labor${over ? " over" : ""}`} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label="Labor budget used">
        <span className="progress-placed" style={{ width: `${pct}%` }} />
      </div>
      <div className="budget-bar-foot muted">
        <span>{formatHours(hours)} logged</span>
        <span className={remaining < 0 ? "negative" : undefined}>
          {remaining < 0 ? `${formatMoney(-remaining)} over` : `${formatMoney(remaining)} left`}
        </span>
      </div>
    </div>
  );
}
