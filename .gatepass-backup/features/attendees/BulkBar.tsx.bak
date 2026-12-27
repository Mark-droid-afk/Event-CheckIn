"use client";

type Props = {
  count: number; total: number; busy: boolean;
  onSelectAll: () => void; onClear: () => void;
  onCheckIn: () => void; onRemove: () => void; onExport: () => void;
};

export default function BulkBar({ count, total, busy, onSelectAll, onClear, onCheckIn, onRemove, onExport }: Props) {
  if (!total && !count) return null;
  const remove = () => { if (window.confirm(`Remove ${count} people from this event? This cannot be undone.`)) onRemove(); };

  return (
    <div className="ap-actions">
      <button className="sm btn-line" onClick={onSelectAll}>Select all ({total})</button>
      {count > 0 && (
        <>
          <b>{count} selected</b>
          <button className="sm" disabled={busy} onClick={onCheckIn}>Check in</button>
          <button className="sm btn-line" onClick={onExport}>Export</button>
          <button className="sm danger" disabled={busy} onClick={remove}>Remove</button>
          <button className="sm btn-line" onClick={onClear}>Clear</button>
        </>
      )}
    </div>
  );
}
