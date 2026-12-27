import { downloadCsv } from "@/lib/download";
import type { AttendeeRow } from "@/features/attendance/domain/attendance";
import type { CustomField } from "@/features/events/domain/event";

export function exportCsv(list: AttendeeRow[], fields: CustomField[], title: string) {
  downloadCsv(list.map(a => ({
    name: a.name,
    section: a.section,
    ...Object.fromEntries(fields.map(f => [f.label, a.extra[f.label] ?? ""])),
    status: a.status,
    time_in: a.checked_in_at ?? "",
    time_out: a.time_out ?? "",
    late: a.late ? "yes" : "",
  })), title);
}
