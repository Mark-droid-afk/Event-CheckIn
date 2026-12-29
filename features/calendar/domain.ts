/** One thing that occupies a place on a day. venueId null = no place (events) or every place (blocks). */
export type Booking = { day: string; venueId: string | null; title: string; blocked: boolean };
export type DayState = "free" | "some" | "full";

export const isoOf = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

/** Weeks start on Sunday. Empty strings pad the start of the month. */
export function monthDays(year: number, month: number): string[] {
  const lead = new Date(year, month, 1).getDay();
  const count = new Date(year, month + 1, 0).getDate();
  return [...Array(lead).fill(""), ...Array.from({ length: count }, (_, i) => isoOf(year, month, i + 1))];
}

export function takenVenues(bookings: Booking[], venueIds: string[]) {
  if (bookings.some(b => b.blocked && b.venueId === null)) return new Set(venueIds);
  return new Set(bookings.map(b => b.venueId).filter((id): id is string => !!id && venueIds.includes(id)));
}

export function dayState(bookings: Booking[], venueIds: string[]): DayState {
  const taken = takenVenues(bookings, venueIds).size;
  if (venueIds.length && taken === venueIds.length) return "full";
  return bookings.length ? "some" : "free";
}
