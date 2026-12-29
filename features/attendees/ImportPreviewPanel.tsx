"use client";
import { useState } from "react";
import type { NewAttendee } from "@/features/attendance/data/attendanceRepository";
import type { ImportPreview } from "./domain/importCsv";

type Props = { preview: ImportPreview; onConfirm: (people: NewAttendee[]) => void; onCancel: () => void };

export default function ImportPreviewPanel({ preview, onConfirm, onCancel }: Props) {
  const [withDuplicates, setWithDuplicates] = useState(false);
  const { valid, duplicates, invalid } = preview;
  const people = withDuplicates ? [...valid, ...duplicates] : valid;

  return (
    <div className="ap-preview">
      <p>
        <b>{valid.length}</b> new · <b>{duplicates.length}</b> duplicates · <b>{invalid.length}</b> invalid
      </p>
      <ul className="ap-list ap-scroll">
        {invalid.map((r) => (
          <li key={r.line}>
            <div>
              Row {r.line}: {r.text}
            </div>
            <span className="ap-chip pending">Invalid</span>
          </li>
        ))}
        {duplicates.map((p, i) => (
          <li key={`d${i}`}>
            <div>
              {p.name} · {p.section}
            </div>
            <span className="ap-chip">Duplicate</span>
          </li>
        ))}
        {valid.map((p, i) => (
          <li key={`v${i}`}>
            <div>
              {p.name} · {p.section}
            </div>
            <span className="ap-chip on">New</span>
          </li>
        ))}
      </ul>
      {duplicates.length > 0 && (
        <label>
          <input type="checkbox" checked={withDuplicates} onChange={(e) => setWithDuplicates(e.target.checked)} /> Add
          duplicates too
        </label>
      )}
      <div className="ap-actions">
        <button className="sm" disabled={!people.length} onClick={() => onConfirm(people)}>
          Save {people.length}
        </button>
        <button className="sm btn-line" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}
