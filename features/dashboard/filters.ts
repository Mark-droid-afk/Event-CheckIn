import { todayISO } from "@/features/events/status";
import type { OverviewEvent, OverviewPerson } from "./domain";

export type Range = "all" | "7" | "30" | "month" | "year" | "custom";
export type Show = "all" | "attendance" | "events" | "activity";
export type Filters = {
  range: Range;
  from: string;
  to: string;
  category: string;
  event: string;
  section: string;
  show: Show;
};

export const NO_FILTERS: Filters = {
  range: "all",
  from: "",
  to: "",
  category: "",
  event: "",
  section: "",
  show: "all",
};

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toLocaleDateString("en-CA");

/** The first and last event date to include. Empty means no limit. */
export function bounds(f: Filters, today = todayISO()): [string, string] {
  if (f.range === "7") return [daysAgo(6), today];
  if (f.range === "30") return [daysAgo(29), today];
  if (f.range === "month") return [`${today.slice(0, 7)}-01`, `${today.slice(0, 7)}-31`];
  if (f.range === "year") return [`${today.slice(0, 4)}-01-01`, `${today.slice(0, 4)}-12-31`];
  if (f.range === "custom") return [f.from, f.to];
  return ["", ""];
}

export function applyFilters(events: OverviewEvent[], people: OverviewPerson[], f: Filters) {
  const [from, to] = bounds(f);
  const chosen = events.filter(
    (e) =>
      (!from || e.date >= from) &&
      (!to || e.date <= to) &&
      (!f.category || e.category === f.category) &&
      (!f.event || e.id === f.event),
  );
  const ids = new Set(chosen.map((e) => e.id));
  return {
    events: chosen,
    people: people.filter((p) => ids.has(p.event_id) && (!f.section || p.section === f.section)),
  };
}
