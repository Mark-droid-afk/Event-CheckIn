import { RULES, check, checkDate } from "@/lib/validation";

export const CATEGORIES = ["Assembly", "Seminar", "Workshop", "Sports", "Cultural", "Meeting", "Outreach", "Other"];

export type EventForm = {
  name: string;
  date: string;
  endDate: string;
  start: string;
  end: string;
  venueId: string;
  capacity: string;
  category: string;
  organizer: string;
  description: string;
  open: boolean;
};
export const emptyForm = (date = ""): EventForm => ({
  name: "",
  date,
  endDate: "",
  start: "",
  end: "",
  venueId: "",
  capacity: "",
  category: "",
  organizer: "",
  description: "",
  open: true,
});

export function checkEventForm(f: EventForm) {
  const errs = {
    name: check(f.name, RULES.eventName),
    date: checkDate(f.date),
    end: f.start && f.end && f.end <= f.start ? "Must be after the start time." : "",
    endDate:
      f.endDate && (checkDate(f.endDate) || f.endDate < f.date || f.endDate > addDays(f.date, 13))
        ? "Pick a day from the start date up to 14 days."
        : "",
    capacity: check(f.capacity, RULES.number),
    organizer: f.organizer ? check(f.organizer, RULES.eventName) : "",
    description: check(f.description, RULES.text),
  };
  return { errs, ok: !Object.values(errs).some(Boolean) };
}

export function addDays(iso: string, days: number) {
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export type Repeat = "none" | "weekly" | "monthly";

/** The same event again every week or month. */
export function repeatForm(f: EventForm, repeat: Repeat, times: number): EventForm[] {
  if (repeat === "none") return [f];
  const span = f.endDate ? Math.round((Date.parse(f.endDate) - Date.parse(f.date)) / 86_400_000) : 0;
  return Array.from({ length: Math.min(Math.max(times, 1), 12) }, (_, i) => {
    let date = addDays(f.date, i * 7);
    if (repeat === "monthly") {
      const [y, m, d] = f.date.split("-").map(Number);
      const last = new Date(Date.UTC(y, m - 1 + i + 1, 0)).getUTCDate();
      date = new Date(Date.UTC(y, m - 1 + i, Math.min(d, last))).toISOString().slice(0, 10);
    }
    return { ...f, date, endDate: f.endDate ? addDays(date, span) : "" };
  });
}

/** The form as database columns. */
export const toRow = (f: EventForm) => ({
  name: f.name.trim(),
  date: f.date,
  end_date: (f.endDate && f.endDate > f.date ? f.endDate : null) as string | null,
  start_time: f.start || null,
  end_time: f.end || null,
  venue_id: f.venueId || null,
  capacity: f.capacity ? Number(f.capacity) : null,
  category: f.category,
  organizer: f.organizer.trim(),
  description: f.description.trim(),
  open_to_members: f.open,
});

/** Turns the database's booking rules into words. */
export const bookingError = (message: string, fallback: string) =>
  message.includes("VENUE_TAKEN")
    ? "That place is already booked on this date. Pick another place or day."
    : message.includes("VENUE_BLOCKED")
      ? "That place is blocked on this date."
      : fallback;
