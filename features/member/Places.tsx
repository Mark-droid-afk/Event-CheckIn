"use client";
import Link from "next/link";
import { useState } from "react";
import { RULES, clean } from "@/lib/validation";
import { shortDate } from "@/lib/format";
import PageHead from "@/features/shell/PageHead";
import { ListSkeleton } from "@/features/shell/Skeleton";
import { useQuery } from "@/features/live/useQuery";
import { todayISO } from "@/features/events/status";
import { isoOf } from "@/features/calendar/domain";
import { fetchVenues } from "@/features/venues/data/venueRepository";
import VenueImage from "@/features/venues/VenueImage";
import { fetchBookings } from "./data";

export default function Places() {
  const { data, error } = useQuery(
    async () => {
      const later = new Date(Date.now() + 60 * 86_400_000);
      const [venues, bookings] = await Promise.all([
        fetchVenues(),
        fetchBookings(todayISO(), isoOf(later.getFullYear(), later.getMonth(), later.getDate())),
      ]);
      return { venues, bookings };
    },
    ["venues", "events", "venue_blocks"],
    "m-places",
  );
  const [q, setQ] = useState("");

  if (!data) return error ? <p className="ap-empty">Could not load places.</p> : <ListSkeleton />;
  const shown = data.venues.filter(
    (v) => v.active && `${v.name} ${v.location}`.toLowerCase().includes(q.trim().toLowerCase()),
  );

  return (
    <>
      <PageHead title="Places" />
      <div className="ap-toolbar">
        <input
          type="search"
          aria-label="Search places"
          placeholder="Search places"
          value={q}
          maxLength={RULES.search.max}
          onChange={(e) => setQ(clean(e.target.value, RULES.search))}
        />
      </div>
      {!shown.length ? (
        <p className="ap-empty">No places to show yet.</p>
      ) : (
        <div className="ap-cards">
          {shown.map((v) => {
            const days = [
              ...new Set(
                data.bookings.filter((b) => b.venueId === v.id || (b.blocked && b.venueId === null)).map((b) => b.day),
              ),
            ].sort();
            return (
              <article key={v.id} className="ap-panel ap-card-item">
                <VenueImage src={v.image_url} name={v.name} />
                <h3>{v.name}</h3>
                <p className="ap-muted">
                  {[v.location, v.capacity && `fits ${v.capacity}`].filter(Boolean).join(" · ") || "No details yet"}
                </p>
                <p>
                  <b>Taken soon:</b> {days.length ? days.slice(0, 4).map(shortDate).join(", ") : "nothing booked"}
                </p>
                <Link href={`/member/requests?venue=${v.id}`} className="btn dark sm">
                  Request this place
                </Link>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
