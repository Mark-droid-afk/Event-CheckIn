export type Point = { label: string; value: number };

export function BarChart({ data }: { data: Point[] }) {
  const max = Math.max(1, ...data.map(d => d.value));
  return (
    <div className="ap-cols" role="img" aria-label="Bar chart">
      {data.map(d => (
        <div className="ap-col" key={d.label}>
          <div className="ap-track">
            <span className="ap-col-val">{d.value}</span>
            <i style={{ height: `${(d.value / max) * 82}%` }} />
          </div>
          <span className="ap-col-lab" title={d.label}>{d.label}</span>
        </div>
      ))}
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
        <circle className="val" cx="60" cy="60" r={r} strokeDasharray={`${(pct / 100) * c} ${c}`} transform="rotate(-90 60 60)" />
      </svg>
      <b>{pct}%</b>
    </div>
  );
}