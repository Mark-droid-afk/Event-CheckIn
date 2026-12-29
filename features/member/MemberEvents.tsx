"use client";
import { useState } from "react";
import { RULES, clean } from "@/lib/validation";
import { shortDate, timeRange } from "@/lib/format";
import PageHead from "@/features/shell/PageHead";
import { ListSkeleton } from "@/features/shell/Skeleton";
import { todayISO } from "@/features/events/status";
import VenueImage from "@/features/venues/VenueImage";
import { useMemberEvents, type MemberEvent } from "./data";
import RegisterModal from "./RegisterModal";

export default function MemberEvents() {
  const { data, error, reload } = useMemberEvents();
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [joining, setJoining] = useState<MemberEvent | null>(null);
  const [msg, setMsg] = useState("");

  if (!data) return error ? <p className="ap-empty">Could not load events.</p> : <ListSkeleton />;
  const open = data.filter((e) => e.open && e.date >= todayISO()).sort((a, b) => a.date.localeCompare(b.date));
  const categories = [...new Set(open.map((e) => e.category).filter(Boolean))];
  const shown = open.filter(
    (e) =>
      (!category || e.category === category) &&
      `${e.name} ${e.venue_name ?? ""}`.toLowerCase().includes(q.trim().toLowerCase()),
  );

  return (
    <>
      <PageHead title="Join events" />
      <div className="ap-toolbar">
        <input
          type="search"
          aria-label="Search events"
          placeholder="Search events or places"
          value={q}
          maxLength={RULES.search.max}
          onChange={(e) => setQ(clean(e.target.value, RULES.search))}
        />
        <select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>
      {msg && (
        <p className="ap-ok" role="status">
          {msg}
        </p>
      )}
      {!shown.length ? (
        <p className="ap-empty">No open events right now. You can request one.</p>
      ) : (
        <div className="ap-cards">
          {shown.map((e) => {
            const left = e.capacity === null ? null : Math.max(0, e.capacity - e.taken);
            return (
              <article key={e.id} className="ap-panel ap-card-item">
                <VenueImage src={e.image_url} name={e.venue_name ?? e.name} />
                <h3>{e.name}</h3>
                <p className="ap-muted">
                  {[shortDate(e.date), timeRange(e.start_time, e.end_time), e.venue_name].filter(Boolean).join(" · ")}
                </p>
                <p className="ap-muted">
                  {[
                    e.category,
                    e.organizer && `by ${e.organizer}`,
                    left === null ? `${e.taken} joined` : left ? `${left} slots left` : "Full",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                {e.description && <p>{e.description}</p>}
                {e.my_status ? (
                  <span className={`ap-chip ${e.my_status === "registered" ? "on" : "pending"}`}>{e.my_status}</span>
                ) : (
                  <button
                    className="btn dark sm"
                    onClick={() => {
                      setMsg("");
                      setJoining(e);
                    }}
                  >
                    {left === 0 ? "Join waiting list" : "Register"}
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}
      {joining && (
        <RegisterModal
          event={joining}
          onClose={() => setJoining(null)}
          onDone={(m) => {
            setJoining(null);
            setMsg(m);
            reload();
          }}
        />
      )}
    </>
  );
}
