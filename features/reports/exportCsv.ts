import Papa from "papaparse";
import type { Attendee } from "@/lib/supabase";
export function exportCsv(list: Attendee[]) {
  const csv = Papa.unparse(list.map(a => ({ name: a.name, section: a.section, checked_in: a.checked_in_at ?? "" })), { escapeFormulae: true });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "attendance.csv"; a.click(); URL.revokeObjectURL(a.href);
}
