type Props = { title: string; note: string; checked: boolean; onChange: (checked: boolean) => void };

export default function ToggleRow({ title, note, checked, onChange }: Props) {
  return (
    <label className="ap-switch">
      <span>
        <b>{title}</b>
        <br />
        <small className="ap-muted">{note}</small>
      </span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}
