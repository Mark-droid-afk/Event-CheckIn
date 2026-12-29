import { db } from "@/lib/supabase";
import { unwrap, useQuery } from "@/features/live/useQuery";
import type { CustomField } from "@/features/events/domain/event";
import type { Booking } from "@/features/calendar/domain";
import { todayISO } from "@/features/events/status";

export type MemberEvent = {
  id: string;
  name: string;
  date: string;
  start_time: string | null;
  end_time: string | null;
  category: string;
  description: string;
  organizer: string;
  venue_name: string | null;
  image_url: string | null;
  capacity: number | null;
  taken: number;
  custom_fields: CustomField[];
  open: boolean;
  my_status: "registered" | "waitlisted" | null;
  token: string | null;
  checked_in_at: string | null;
  excuse_status: "pending" | "approved" | "declined" | null;
  excuse_reply: string | null;
  end_date: string | null;
  my_rating: number | null;
};

export const useMemberEvents = () =>
  useQuery(
    () => unwrap<MemberEvent[]>(db.rpc("member_events")),
    ["events", "attendees", "excuses", "event_ratings"],
    "m-events",
  );

export async function fetchBookings(from: string, to: string): Promise<Booking[]> {
  const rows = await unwrap<{ day: string; venue_id: string | null; title: string; blocked: boolean }[]>(
    db.rpc("member_calendar", { p_from: from, p_to: to }),
  );
  return rows.map((r) => ({ day: r.day, venueId: r.venue_id, title: r.title, blocked: r.blocked }));
}

export const upcomingTickets = (events: MemberEvent[]) =>
  events
    .filter((e) => e.my_status && (e.end_date ?? e.date) >= todayISO())
    .sort((a, b) => a.date.localeCompare(b.date));

/** Events I registered for that are over, plus any I was scanned into. */
export const pastEvents = (events: MemberEvent[]) =>
  events.filter((e) => e.my_status && ((e.end_date ?? e.date) < todayISO() || e.checked_in_at));

const WORDS: Record<string, string> = {
  CONSENT_NEEDED: "Tick the consent box first.",
  NOT_OPEN: "Registration for this event is closed.",
  NOT_REGISTERED: "You can only send an excuse for an event you registered for and did not attend.",
  NOT_ALLOWED: "Your account cannot do that yet.",
  CHECKIN_CLOSED: "Poster check-in is not open for this event.",
  NOT_TODAY: "Check-in opens on the day of the event.",
  WAITLISTED: "You are still on the waiting list.",
  NOT_ATTENDED: "Only people who attended can do this.",
};
export const memberError = (message: string) =>
  Object.entries(WORDS).find(([code]) => message.includes(code))?.[1] ?? "Something went wrong. Try again.";
