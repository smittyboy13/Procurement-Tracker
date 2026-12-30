import { formatMoney, percent } from "@/lib/money";

type Props = {
  budget: number;
  committed: number;
  received?: number;
  label?: string;
  progressClassName?: string;
  ariaLabel?: string;
  showReceived?: boolean;
};

export function BudgetBar({
  budget,
  committed,
  received = 0,
  label = "Materials",
  progressClassName = "",
  ariaLabel,
  showReceived = true,
}: Props) {
  const over = committed > budget && budget > 0;
  const committedPct = Math.min(100, percent(committed, budget));
  const receivedPct = Math.min(committedPct, percent(received, budget));
  const remaining = budget - committed;
  const progressClass = `progress${progressClassName ? ` ${progressClassName}` : ""}${over ? " over" : ""}`;
  return (
    <div className="budget-bar">
      <div className="budget-bar-head">
        <span className="label">{label}</span>
        <span className="muted">
          {formatMoney(committed)} of {formatMoney(budget)}
        </span>
      </div>
      <div
        className={progressClass}
        role="progressbar"
        aria-valuenow={Math.round(committedPct)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={ariaLabel ?? `${label} budget used`}
      >
        <span className="progress-placed" style={{ width: `${committedPct}%` }} />
        {showReceived ? <span className="progress-received" style={{ width: `${receivedPct}%` }} /> : null}
      </div>
      <div className="budget-bar-foot muted">
        {showReceived ? <span>{formatMoney(received)} received</span> : <span />}
        <span className={remaining < 0 ? "negative" : undefined}>
          {remaining < 0 ? `${formatMoney(-remaining)} over` : `${formatMoney(remaining)} left`}
        </span>
      </div>
    </div>
  );
}
