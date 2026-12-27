const today = () => new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });

export default function PageHead({ title, note, children }: { title: string; note?: string; children?: React.ReactNode }) {
  return (
    <header className="ap-head">
      <div><p className="ap-eyebrow">{note ?? today()}</p><h1>{title}</h1></div>
      {children && <div className="ap-head-actions">{children}</div>}
    </header>
  );
}