import type { AttendeeRow } from "@/features/attendance/domain/attendance";
import type { CustomField } from "@/features/events/domain/event";
import type { Report } from "./types";

const time = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })
    : "";

export function attendeeReport(
  list: AttendeeRow[],
  fields: CustomField[],
  title: string,
  excused: Set<string> = new Set(),
): Report {
  const present = list.filter((a) => a.checked_in_at).length;
  const remark = (a: AttendeeRow) =>
    a.status === "waitlisted"
      ? "Waitlisted"
      : a.checked_in_at
        ? a.late
          ? "Late"
          : "Present"
        : a.member_id && excused.has(a.member_id)
          ? "Excused"
          : "Absent";
  return {
    title,
    description: "Attendance list of registered participants",
    meta: [
      ["Present", present],
      ["Not present", list.length - present],
    ],
    columns: [
      { key: "no", label: "No.", width: 16, align: "right" },
      { key: "name", label: "Name", width: 30 },
      { key: "section", label: "Section", width: 16 },
      ...fields.map((f) => ({ key: `f:${f.label}`, label: f.label, width: 16 })),
      { key: "in", label: "Time in", width: 18 },
      { key: "out", label: "Time out", width: 18 },
      { key: "remark", label: "Remarks", width: 14 },
    ],
    rows: list.map((a, i) => ({
      no: i + 1,
      name: a.name,
      section: a.section,
      in: time(a.checked_in_at),
      out: time(a.time_out),
      remark: remark(a),
      ...Object.fromEntries(fields.map((f) => [`f:${f.label}`, a.extra[f.label] ?? ""])),
    })),
  };
}
