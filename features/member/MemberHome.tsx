"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { shortDate, timeRange } from "@/lib/format";
import PageHead from "@/features/shell/PageHead";
import { longToday } from "@/features/shell/today";
import { OverviewSkeleton } from "@/features/shell/Skeleton";
import Stat from "@/features/dashboard/Stat";
import { useQuery } from "@/features/live/useQuery";
import { useLive } from "@/features/live/useLive";
import { useCurrentProfile } from "@/features/auth/ProfileContext";
import { displayName } from "@/features/auth/displayName";
import { todayISO } from "@/features/events/status";
import MonthCalendar, { thisMonth } from "@/features/calendar/MonthCalendar";
import { isoOf, takenVenues, type Booking } from "@/features/calendar/domain";
import { fetchVenues } from "@/features/venues/data/venueRepository";
import VenueImage from "@/features/venues/VenueImage";
import { fetchAnnouncements } from "@/features/announcements/data";
import AnnouncementList from "@/features/announcements/AnnouncementList";
import { fetchBookings, pastEvents, upcomingTickets, useMemberEvents } from "./data";

function useBookings(from: string, to: string) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const load = useCallback(() => {
    fetchBookings(from, to)
      .then(setBookings)
      .catch(() => {});
  }, [from, to]);
  useEffect(() => {
    load();
  }, [load]);
  useLive(["events", "venue_blocks"], load);
  return bookings;
}

export default function MemberHome() {
  const me = useCurrentProfile();
  const events = useMemberEvents();
  const venues = useQuery(fetchVenues, ["venues"], "venue-list");
  const news = useQuery(fetchAnnouncements, ["announcements"], "news");
  const [month, setMonth] = useState(thisMonth);
  const [day, setDay] = useState(todayISO);
  const bookings = useBookings(
    isoOf(month.year, month.month, 1),
    isoOf(month.year, month.month, new Date(month.year, month.month + 1, 0).getDate()),
  );

  if (!events.data)
    return events.error ? (
      <p className="ap-empty">Could not load your page. An officer needs to run the 004 database script.</p>
    ) : (
      <OverviewSkeleton />
    );

  const places = (venues.data ?? []).filter((v) => v.active);
  const tickets = upcomingTickets(events.data);
  const past = pastEvents(events.data);
  const attended = past.filter((e) => e.checked_in_at).length;
  const openNow = events.data.filter((e) => e.open && !e.my_status && e.date >= todayISO()).length;
  const onDay = bookings.filter((b) => b.day === day);
  const taken = takenVenues(
    onDay,
    places.map((v) => v.id),
  );

  return (
    <>
      <PageHead title={`Hello, ${displayName(me)}`} eyebrow={longToday()}>
        <Link href="/member/events" className="btn">
          Join an event
        </Link>
      </PageHead>

      <div className="ap-stats">
        <Stat value={tickets.length} label="My tickets" accent="var(--cyan)" />
        <Stat value={openNow} label="Open to join" />
        <Stat value={attended} label="Attended" accent="var(--coral)" />
        <Stat
          value={`${past.length ? Math.round((attended / past.length) * 100) : 0}%`}
          label="My attendance"
          accent="#ffe08a"
        />
      </div>

      <div className="ap-split">
        <section className="ap-panel">
          <h2>Availability calendar</h2>
          <MonthCalendar
            value={month}
            onMonth={setMonth}
            bookings={bookings}
            venueIds={places.map((v) => v.id)}
            selected={day}
            onSelect={setDay}
          />
        </section>
        <section className="ap-panel">
          <h2>Places on {shortDate(day)}</h2>
          {!places.length ? (
            <p className="ap-empty">No places have been added yet.</p>
          ) : (
            <ul className="ap-places">
              {places.map((v) => {
                const busy = taken.has(v.id);
                const why = onDay.find((b) => b.venueId === v.id || (b.blocked && b.venueId === null))?.title;
                return (
                  <li key={v.id}>
                    <VenueImage src={v.image_url} name={v.name} />
                    <div>
                      <b>{v.name}</b>
                      <small className="ap-muted">{busy ? why : v.location || "Free all day"}</small>
                    </div>
                    {busy ? (
                      <span className="ap-chip live-off">Occupied</span>
                    ) : day >= todayISO() ? (
                      <Link href={`/member/requests?venue=${v.id}&date=${day}`} className="ap-chip on">
                        Request
                      </Link>
                    ) : (
                      <span className="ap-chip">Free</span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {onDay
            .filter((b) => !b.venueId && !b.blocked)
            .map((b, i) => (
              <p key={i} className="ap-muted">
                Also on this day: {b.title}
              </p>
            ))}
        </section>
      </div>

      <div className="ap-grid">
        <section className="ap-panel ap-span-6">
          <h2>My next events</h2>
          {tickets.length ? (
            <ul className="ap-list">
              {tickets.slice(0, 4).map((e) => (
                <li key={e.id}>
                  <div>
                    <b>{e.name}</b>
                    <br />
                    <small className="ap-muted">
                      {[shortDate(e.date), timeRange(e.start_time, e.end_time), e.venue_name]
                        .filter(Boolean)
                        .join(" · ")}
                    </small>
                  </div>
                  <Link href="/member/tickets" className="ap-linkbtn">
                    Ticket
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="ap-empty">
              You have no tickets yet. <Link href="/member/events">Find an event</Link>
            </p>
          )}
        </section>
        <section className="ap-panel ap-span-6">
          <div className="ap-panel-head">
            <h2>Announcements</h2>
            <Link href="/member/announcements" className="ap-linkbtn">
              See more
            </Link>
          </div>
          <AnnouncementList items={(news.data ?? []).slice(0, 3)} />
        </section>
      </div>
    </>
  );
}
