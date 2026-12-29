export type EventStatus = "upcoming" | "live" | "finished";

export const todayISO = () => new Date().toLocaleDateString("en-CA");

export const eventStatus = (date: string, today = todayISO(), end?: string | null): EventStatus =>
  date > today ? "upcoming" : (end ?? date) >= today ? "live" : "finished";

const parse = (date: string) => new Date(`${date}T00:00:00`);
export const formatLongDate = (date: string) =>
  parse(date).toLocaleDateString(undefined, { weekday: "long", year: "numeric", month: "long", day: "numeric" });
export const dayParts = (date: string) => ({
  day: parse(date).getDate(),
  month: parse(date).toLocaleDateString(undefined, { month: "short" }),
});
