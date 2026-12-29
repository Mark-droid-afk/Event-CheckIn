export default function Stat({ value, label, accent }: { value: number | string; label: string; accent?: string }) {
  return (
    <div className="ap-stat" style={accent ? { ["--acc" as string]: accent } : undefined}>
      <b>{value}</b>
      <span>{label}</span>
    </div>
  );
}
