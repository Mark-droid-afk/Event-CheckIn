import { eventStatus, todayISO } from "@/features/events/status";
import type { Point } from "./charts";

export type OverviewEvent = { id: string; name: string; date: string; archived: boolean; category?: string };
export type OverviewPerson = {
  id: string;
  name: string;
  section: string;
  event_id: string;
  checked_in_at: string | null;
  status: string;
};

const DAY = 86_400_000;
const dayKey = (d: Date) => d.toLocaleDateString("en-CA");

/** Check-ins for each of the last 7 days, oldest first. */
function lastWeek(stamps: string[], end: number): Point[] {
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(end - (6 - i) * DAY);
    return { key: dayKey(d), label: d.toLocaleDateString(undefined, { weekday: "short" }), value: 0 };
  });
  for (const s of stamps) {
    const bucket = days.find((d) => d.key === dayKey(new Date(s)));
    if (bucket) bucket.value++;
  }
  return days.map(({ label, value }) => ({ label, value }));
}

export function countBy<T>(list: T[], key: (item: T) => string, limit = 6): Point[] {
  const counts = new Map<string, number>();
  for (const item of list) counts.set(key(item), (counts.get(key(item)) ?? 0) + 1);
  return [...counts]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([label, value]) => ({ label, value }));
}

export function buildOverview(
  events: OverviewEvent[],
  people: OverviewPerson[],
  feedbackWaiting: number,
  officersPending: number,
  weekEnd = Date.now(),
) {
  const names = new Map(events.map((e) => [e.id, e.name]));
  const registered = people.filter((p) => p.status === "registered");
  const present = people.filter((p) => p.checked_in_at);
  const today = todayISO();
  const active = events.filter((e) => !e.archived);

  return {
    events,
    registered: registered.length,
    checkedIn: present.length,
    waitlisted: people.length - registered.length,
    todayCheckIns: present.filter((p) => dayKey(new Date(p.checked_in_at!)) === today).length,
    week: lastWeek(
      present.map((p) => p.checked_in_at!),
      weekEnd,
    ),
    sections: countBy(present, (p) => p.section || "No section"),
    statuses: (["live", "upcoming", "finished"] as const).map((s, i) => ({
      label: ["Today", "Upcoming", "Finished"][i],
      value: active.filter((e) => eventStatus(e.date, today) === s).length,
    })),
    topEvents: countBy(present, (p) => names.get(p.event_id) ?? "Event", 5),
    recent: [...present]
      .sort((a, b) => b.checked_in_at!.localeCompare(a.checked_in_at!))
      .slice(0, 6)
      .map((p) => ({ id: p.id, name: p.name, at: p.checked_in_at!, event: names.get(p.event_id) ?? "Event" })),
    feedbackWaiting,
    officersPending,
  };
}
