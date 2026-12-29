export type ReportEvent = { id: string; name: string; date: string };
export type ReportAttendee = { event_id: string; section: string; checked_in_at: string | null };
export type Rate = { key: string; label: string; present: number; total: number; rate: number };

function rate(key: string, label: string, list: ReportAttendee[]): Rate {
  const present = list.filter((a) => a.checked_in_at).length;
  return { key, label, present, total: list.length, rate: list.length ? Math.round((present / list.length) * 100) : 0 };
}

function groupBy(list: ReportAttendee[], key: (a: ReportAttendee) => string) {
  const groups = new Map<string, ReportAttendee[]>();
  for (const a of list) {
    const k = key(a);
    const group = groups.get(k);
    if (group) group.push(a);
    else groups.set(k, [a]);
  }
  return groups;
}

/** Attendance per event, oldest first, so the chart reads as a trend. Future events are left out. */
export function byEvent(events: ReportEvent[], attendees: ReportAttendee[], today: string): Rate[] {
  const groups = groupBy(attendees, (a) => a.event_id);
  return events
    .filter((e) => e.date <= today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((e) => rate(e.id, e.name, groups.get(e.id) ?? []));
}

export function bySection(events: ReportEvent[], attendees: ReportAttendee[], today: string): Rate[] {
  const past = new Set(events.filter((e) => e.date <= today).map((e) => e.id));
  const groups = groupBy(
    attendees.filter((a) => past.has(a.event_id)),
    (a) => a.section || "No section",
  );
  return [...groups]
    .map(([section, list]) => rate(section, section, list))
    .sort((a, b) => b.rate - a.rate || b.total - a.total);
}
