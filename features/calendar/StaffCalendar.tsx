"use client";
import Link from "next/link";
import { useState } from "react";
import { db } from "@/lib/supabase";
import { shortDate, timeRange } from "@/lib/format";
import PageHead from "@/features/shell/PageHead";
import { ListSkeleton } from "@/features/shell/Skeleton";
import Stat from "@/features/dashboard/Stat";
import { unwrap, useQuery } from "@/features/live/useQuery";
import { todayISO } from "@/features/events/status";
import NewEventModal from "@/features/events/NewEventModal";
import { addDays } from "@/features/events/domain/eventForm";
import Icon from "@/features/ui/Icon";
import { fetchBlocks, fetchVenues } from "@/features/venues/data/venueRepository";
import MonthCalendar, { thisMonth } from "./MonthCalendar";
import { isoOf, type Booking } from "./domain";

type Ev = {
  id: string;
  name: string;
  date: string;
  end_date: string | null;
  start_time: string | null;
  end_time: string | null;
  venue_id: string | null;
};

const daysOf = (e: Ev) => {
  const days = [e.date];
  while (e.end_date && days.length < 14 && days[days.length - 1] < e.end_date) days.push(addDays(e.date, days.length));
  return days;
};

export default function StaffCalendar() {
  const { data, error, reload } = useQuery(async () => {
    const [events, venues, blocks] = await Promise.all([
      unwrap<Ev[]>(
        db
          .from("events")
          .select("id,name,date,end_date,start_time,end_time,venue_id")
          .eq("archived", false)
          .order("date"),
      ),
      fetchVenues(),
      fetchBlocks(),
    ]);
    return { events, venues, blocks };
  }, ["events", "venues", "venue_blocks"]);
  const [month, setMonth] = useState(thisMonth);
  const [day, setDay] = useState(todayISO);
  const [adding, setAdding] = useState(false);

  if (!data)
    return error ? (
      <p className="ap-empty">Could not load the calendar. Run the 004 database script.</p>
    ) : (
      <ListSkeleton />
    );

  const nameOf = (id: string | null) => data.venues.find((v) => v.id === id)?.name;
  const bookings: Booking[] = [
    ...data.events.flatMap((e) =>
      daysOf(e).map((d) => ({ day: d, venueId: e.venue_id, title: e.name, blocked: false })),
    ),
    ...data.blocks.map((b) => ({
      day: b.date,
      venueId: b.venue_id,
      title: b.reason || "Not available",
      blocked: true,
    })),
  ];
  const from = isoOf(month.year, month.month, 1),
    to = isoOf(month.year, month.month, 31);
  const inMonth = data.events.filter((e) => e.date >= from && e.date <= to);
  const onDay = data.events.filter((e) => daysOf(e).includes(day));
  const blocked = data.blocks.filter((b) => b.date === day);

  return (
    <>
      <PageHead title="Calendar">
        <button className="btn" onClick={() => setAdding(true)}>
          <Icon name="plus" size={18} />
          New event on this day
        </button>
      </PageHead>
      {adding && (
        <NewEventModal
          date={day}
          onClose={() => setAdding(false)}
          onCreated={() => {
            setAdding(false);
            reload();
          }}
        />
      )}

      <div className="ap-stats">
        <Stat value={inMonth.length} label="Events this month" accent="var(--cyan)" />
        <Stat value={new Set(inMonth.map((e) => e.date)).size} label="Busy days" />
        <Stat
          value={new Set(inMonth.map((e) => e.venue_id).filter(Boolean)).size}
          label="Places used"
          accent="#d8b4fe"
        />
        <Stat
          value={data.blocks.filter((b) => b.date >= from && b.date <= to).length}
          label="Blocked days"
          accent="var(--coral)"
        />
      </div>

      <div className="ap-split">
        <section className="ap-panel">
          <MonthCalendar
            value={month}
            onMonth={setMonth}
            bookings={bookings}
            venueIds={data.venues.filter((v) => v.active).map((v) => v.id)}
            selected={day}
            onSelect={setDay}
          />
        </section>
        <section className="ap-panel">
          <h2>{shortDate(day)}</h2>
          {!onDay.length && !blocked.length && <p className="ap-empty">Nothing booked on this day.</p>}
          <ul className="ap-list">
            {onDay.map((e) => (
              <li key={e.id}>
                <div>
                  <Link href={`/dashboard/events/${e.id}`}>
                    <b>{e.name}</b>
                  </Link>
                  <br />
                  <small className="ap-muted">
                    {[timeRange(e.start_time, e.end_time), nameOf(e.venue_id) ?? "No place set"]
                      .filter(Boolean)
                      .join(" · ")}
                  </small>
                </div>
              </li>
            ))}
            {blocked.map((b) => (
              <li key={b.id}>
                <div>
                  <b>{b.reason || "Not available"}</b>
                  <br />
                  <small className="ap-muted">{nameOf(b.venue_id) ?? "All places"}</small>
                </div>
                <span className="ap-chip pending">Blocked</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
