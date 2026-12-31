import { LABOR_CODES } from "@/lib/labor-codes";

export function LaborCodesKey() {
  return (
    <div className="po-legend-panel labor-codes-key">
      <h3 className="po-legend-title">Labor codes</h3>
      <dl className="labor-codes-key-list">
        {LABOR_CODES.map((item) => (
          <div key={item.code} className="labor-codes-key-row">
            <dt className="labor-codes-key-code">{item.code}</dt>
            <dd>{item.label}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}