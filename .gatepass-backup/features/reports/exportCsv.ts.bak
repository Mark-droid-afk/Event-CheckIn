import Papa from "papaparse";
import type { AttendeeRow } from "@/features/attendance/domain/attendance";
import type { CustomField } from "@/features/events/domain/event";

export function exportCsv(list: AttendeeRow[], fields: CustomField[], title: string) {
  const csv = Papa.unparse(list.map(a => ({
    name: a.name,
    section: a.section,
    ...Object.fromEntries(fields.map(f => [f.label, a.extra[f.label] ?? ""])),
    status: a.status,
    time_in: a.checked_in_at ?? "",
    time_out: a.time_out ?? "",
    late: a.late ? "yes" : "",
  })), { escapeFormulae: true });

  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  link.download = `${title.replace(/[^\p{L}\p{N} .-]/gu, "")}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
}