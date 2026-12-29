export type Point = { label: string; value: number };

type BarProps = { data: Point[]; unit?: "%" | "" };

/** Bars with the same numbers written underneath, so nobody has to guess from the height. */
export function BarChart({ data, unit = "" }: BarProps) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const total = data.reduce((sum, d) => sum + d.value, 0);
  const top = data.reduce((best, d) => (d.value > best.value ? d : best), data[0] ?? { label: "-", value: 0 });
  const average = data.length ? Math.round((total / data.length) * 10) / 10 : 0;

  return (
    <div>
      <div className="ap-cols" role="img" aria-label="Bar chart">
        {data.map((d, i) => (
          <div className="ap-col" key={`${d.label}-${i}`}>
            <div className="ap-track">
              <span className="ap-col-val">
                {d.value}
                {unit}
              </span>
              <i style={{ height: `${(d.value / max) * 82}%` }} />
            </div>
            <span className="ap-col-lab" title={d.label}>
              {d.label}
            </span>
          </div>
        ))}
      </div>

      <dl className="ap-facts">
        {unit !== "%" && (
          <div>
            <dt>Total</dt>
            <dd>{total}</dd>
          </div>
        )}
        <div>
          <dt>Highest</dt>
          <dd>{top.value ? `${top.label} (${top.value}${unit})` : "-"}</dd>
        </div>
        {unit === "%" && (
          <div>
            <dt>Average</dt>
            <dd>{average}%</dd>
          </div>
        )}
      </dl>
      <ul className="ap-legend">
        {data.map((d, i) => (
          <li key={`${d.label}-${i}`}>
            <span>{d.label}</span>
            <b>
              {d.value}
              {unit}
            </b>
            {unit !== "%" && <small>{total ? Math.round((d.value / total) * 100) : 0}%</small>}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Ring({ value, total, size = 128 }: { value: number; total: number; size?: number }) {
  const pct = total ? Math.round((value / total) * 100) : 0;
  const r = 46;
  const c = 2 * Math.PI * r;
  return (
    <div className="ap-ring" style={{ width: size, height: size }} role="img" aria-label={`${pct} percent`}>
      <svg viewBox="0 0 120 120">
        <circle className="trk" cx="60" cy="60" r={r} />
        <circle
          className="val"
          cx="60"
          cy="60"
          r={r}
          strokeDasharray={`${(pct / 100) * c} ${c}`}
          transform="rotate(-90 60 60)"
        />
      </svg>
      <b>{pct}%</b>
    </div>
  );
}

/** A ring with its two parts spelled out beside it. */
export function RingPanel({
  value,
  total,
  done,
  rest,
  size = 220,
  stacked = true,
}: {
  value: number;
  total: number;
  done: string;
  rest: string;
  size?: number;
  stacked?: boolean;
}) {
  return (
    <div className={`ap-ringpanel ${stacked ? "stacked" : ""}`}>
      <Ring value={value} total={total} size={size} />
      <ul className="ap-legend single">
        <li>
          <i className="hot" />
          <span>{done}</span>
          <b>{value}</b>
        </li>
        <li>
          <i />
          <span>{rest}</span>
          <b>{Math.max(0, total - value)}</b>
        </li>
        <li>
          <span>Total</span>
          <b>{total}</b>
        </li>
      </ul>
    </div>
  );
}
