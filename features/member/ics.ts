import type { MemberEvent } from "./data";

const esc = (s: string) => s.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
const day = (iso: string) => iso.replace(/-/g, "");

/** Saves the event as a calendar file that phones and Google Calendar understand. */
export function addToCalendar(e: MemberEvent) {
  const stamp = (t: string) => `${day(e.date)}T${t.slice(0, 5).replace(":", "")}00`;
  const when = e.start_time
    ? [`DTSTART:${stamp(e.start_time)}`, `DTEND:${stamp(e.end_time ?? e.start_time)}`]
    : [`DTSTART;VALUE=DATE:${day(e.date)}`];
  const text = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//GatePass//EN",
    "BEGIN:VEVENT",
    `UID:${e.id}@gatepass`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d{3}/g, "")}`,
    ...when,
    `SUMMARY:${esc(e.name)}`,
    `LOCATION:${esc(e.venue_name ?? "")}`,
    `DESCRIPTION:${esc(e.description)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type: "text/calendar" }));
  link.download = `${e.name.replace(/[^\p{L}\p{N} .-]/gu, "")}.ics`;
  link.click();
  URL.revokeObjectURL(link.href);
}
