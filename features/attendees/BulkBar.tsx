"use client";
import { useConfirm } from "@/features/ui/ConfirmProvider";

type Props = {
  count: number;
  total: number;
  busy: boolean;
  onSelectAll: () => void;
  onClear: () => void;
  onCheckIn: () => void;
  onRemove: () => void;
  exporter: React.ReactNode;
};

export default function BulkBar({ count, total, busy, onSelectAll, onClear, onCheckIn, onRemove, exporter }: Props) {
  const confirm = useConfirm();
  if (!total && !count) return null;
  const remove = async () => {
    if (
      await confirm({
        title: "Remove people?",
        message: `Remove ${count} people from this event. This cannot be undone.`,
        action: "Remove",
        danger: true,
      })
    )
      onRemove();
  };
  const checkIn = async () => {
    if (await confirm({ title: "Check in selected?", message: `Check in ${count} people.`, action: "Check in" }))
      onCheckIn();
  };

  return (
    <div className="ap-actions">
      <button className="sm btn-line" onClick={onSelectAll}>
        Select all ({total})
      </button>
      {count > 0 && (
        <>
          <b>{count} selected</b>
          <button className="sm" disabled={busy} onClick={checkIn}>
            Check in
          </button>
          {exporter}
          <button className="sm danger" disabled={busy} onClick={remove}>
            Remove
          </button>
          <button className="sm btn-line" onClick={onClear}>
            Clear
          </button>
        </>
      )}
    </div>
  );
}
