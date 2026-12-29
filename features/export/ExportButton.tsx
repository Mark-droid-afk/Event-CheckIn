"use client";
import { useState } from "react";
import Modal from "@/features/ui/Modal";
import Icon from "@/features/ui/Icon";
import { fetchOrg } from "@/features/org/data";
import { toCsv } from "./toCsv";
import { toExcel } from "./toExcel";
import { toPdf } from "./toPdf";
import type { Report } from "./types";

type Props = { report: () => Report; label?: string; disabled?: boolean; className?: string };
const FORMATS = [
  ["excel", "Excel (.xlsx)", "For editing and computing"],
  ["pdf", "PDF / Print", "For printing and signing"],
  ["csv", "CSV", "For other systems"],
] as const;

export default function ExportButton({ report, label = "Export", disabled, className = "btn btn-line sm" }: Props) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");

  const run = async (format: (typeof FORMATS)[number][0]) => {
    setError("");
    try {
      const org = await fetchOrg();
      const doc = report();
      if (format === "excel") await toExcel(doc, org);
      else if (format === "csv") toCsv(doc, org);
      setOpen(false);
      if (format === "pdf") toPdf(doc, org);
    } catch {
      setError("Could not make the file. Check that you ran npm install.");
    }
  };

  return (
    <>
      <button type="button" className={className} disabled={disabled} onClick={() => setOpen(true)}>
        <Icon name="csv" size={16} /> {label}
      </button>
      {open && (
        <Modal title="Export" onClose={() => setOpen(false)}>
          <div className="ap-formats">
            {FORMATS.map(([key, name, note]) => (
              <button type="button" key={key} onClick={() => run(key)}>
                <b>{name}</b>
                <small>{note}</small>
              </button>
            ))}
          </div>
          {error && (
            <p className="err" role="alert">
              {error}
            </p>
          )}
          <div className="ap-modal-actions">
            <button type="button" className="btn btn-line" onClick={() => setOpen(false)}>
              Close
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
