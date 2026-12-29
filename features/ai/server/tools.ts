import type { SupabaseClient } from "@supabase/supabase-js";
import { atRisk, eventRates, sectionTrends, trend, upcomingForecasts } from "@/features/insights/domain";
import { fetchRecords } from "@/features/insights/records";
import type { Tool } from "./llm";

// Every query runs with the signed-in person's own permissions, and all tools only read.
const none = { type: "object" as const, properties: {} };
const nameInput = (key: string, description: string) => ({
  type: "object" as const,
  properties: { [key]: { type: "string", description } },
  required: [key],
});
const like = (v: unknown) =>
  `%${String(v ?? "")
    .replace(/[%_\\]/g, "")
    .slice(0, 80)}%`;

export const STAFF_TOOLS: Tool[] = [
  {
    name: "organization_now",
    description:
      "Upcoming events, how many requests and excuse letters are waiting, equipment not yet returned and the latest announcements.",
    input_schema: none,
  },
  {
    name: "attendance_overview",
    description:
      "Finished events with turnout, recent trend, sections, people who keep missing events, and forecasts for upcoming events.",
    input_schema: none,
  },
  {
    name: "event_attendance",
    description: "Who attended and who did not for one event, found by part of its name.",
    input_schema: nameInput("event_name", "Part of the event name"),
  },
  {
    name: "person_record",
    description: "One person's events and whether they attended, found by part of their name.",
    input_schema: nameInput("name", "Part of the person's name"),
  },
];

export const MEMBER_TOOLS: Tool[] = [
  {
    name: "my_events",
    description: "Events open to this member or joined by them, with their registration, attendance and excuse status.",
    input_schema: none,
  },
  {
    name: "places_and_bookings",
    description: "The places and which dates are taken or blocked, for the next 30 days.",
    input_schema: none,
  },
  { name: "announcements", description: "The latest announcements from the officers.", input_schema: none },
];

export function staffRunner(db: SupabaseClient, today: string) {
  return async (name: string, input: Record<string, unknown>) => {
    if (name === "organization_now") {
      const waiting = (table: string) =>
        db.from(table).select("id", { count: "exact", head: true }).eq("status", "pending");
      const [events, requests, excuses, loans, news] = await Promise.all([
        db
          .from("events")
          .select("name,date,start_time,category")
          .gte("date", today)
          .eq("archived", false)
          .order("date")
          .limit(8),
        waiting("event_requests"),
        waiting("excuses"),
        db.from("loans").select("borrower,quantity,due,equipment(name)").is("returned_at", null).limit(15),
        db.from("announcements").select("title,created_at").order("created_at", { ascending: false }).limit(5),
      ]);
      return {
        upcomingEvents: events.data ?? [],
        waitingEventRequests: requests.count ?? 0,
        waitingExcuseLetters: excuses.count ?? 0,
        equipmentOut: loans.data ?? [],
        announcements: news.data ?? [],
      };
    }
    if (name === "attendance_overview") {
      const records = await fetchRecords(db);
      const rates = eventRates(records, today);
      return {
        trend: trend(rates),
        finishedEvents: rates.slice(-12).map((e) => ({
          name: e.name,
          date: e.date,
          category: e.category,
          registered: e.total,
          attended: e.present,
          rate: e.rate,
        })),
        sections: sectionTrends(records, today),
        keepsMissing: atRisk(records, today)
          .slice(0, 15)
          .map(({ key: _key, ...p }) => p),
        upcoming: upcomingForecasts(records, today).map(({ id: _id, ...e }) => e),
      };
    }
    if (name === "event_attendance") {
      const found = await db
        .from("events")
        .select("id,name,date")
        .ilike("name", like(input.event_name))
        .order("date", { ascending: false })
        .limit(5);
      const event = found.data?.[0];
      if (!event) return { error: "No event has that name." };
      const seats = await db
        .from("attendees")
        .select("name,section,checked_in_at")
        .eq("event_id", event.id)
        .eq("status", "registered")
        .order("name")
        .limit(1000);
      const rows = seats.data ?? [];
      return {
        event: event.name,
        date: event.date,
        otherMatches: found.data!.slice(1).map((e) => `${e.name} (${e.date})`),
        registered: rows.length,
        // true counts first; long name lists are cut to fit the AI limit
        attendedCount: rows.filter((r) => r.checked_in_at).length,
        attended: rows
          .filter((r) => r.checked_in_at)
          .map((r) => `${r.name} (${r.section})`)
          .slice(0, 60),
        notCheckedIn: rows
          .filter((r) => !r.checked_in_at)
          .map((r) => `${r.name} (${r.section})`)
          .slice(0, 60),
      };
    }
    if (name === "person_record") {
      const seats = await db
        .from("attendees")
        .select("name,section,checked_in_at,status,events(name,date)")
        .ilike("name", like(input.name))
        .limit(40);
      return (seats.data ?? []).map((s) => ({
        person: s.name,
        section: s.section,
        status: s.status,
        attended: !!s.checked_in_at,
        event: s.events,
      }));
    }
    return { error: "Unknown tool." };
  };
}

export function memberRunner(db: SupabaseClient, today: string) {
  return async (name: string) => {
    if (name === "my_events") {
      const r = await db.rpc("member_events");
      return ((r.data ?? []) as Record<string, unknown>[]).slice(0, 30).map((e) => ({
        name: e.name,
        date: e.date,
        starts: e.start_time,
        ends: e.end_time,
        place: e.venue_name,
        category: e.category,
        canRegister: e.open,
        myStatus: e.my_status,
        iAttended: !!e.checked_in_at,
        myExcuse: e.excuse_status,
      }));
    }
    if (name === "places_and_bookings") {
      const to = new Date(Date.parse(today) + 30 * 86_400_000).toISOString().slice(0, 10);
      const [places, bookings] = await Promise.all([
        db.from("venues").select("id,name,location,capacity").eq("active", true),
        db.rpc("member_calendar", { p_from: today, p_to: to }),
      ]);
      const names = new Map((places.data ?? []).map((p) => [p.id, p.name]));
      return {
        from: today,
        to,
        places: (places.data ?? []).map(({ id: _id, ...p }) => p),
        taken: (
          (bookings.data ?? []) as { day: string; venue_id: string | null; title: string; blocked: boolean }[]
        ).map((b) => ({
          date: b.day,
          place: b.venue_id ? names.get(b.venue_id) : "all places",
          what: b.title,
          blocked: b.blocked,
        })),
      };
    }
    if (name === "announcements") {
      const r = await db
        .from("announcements")
        .select("title,body,created_at")
        .order("created_at", { ascending: false })
        .limit(5);
      return r.data ?? [];
    }
    return { error: "Unknown tool." };
  };
}
