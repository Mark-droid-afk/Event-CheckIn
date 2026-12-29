"use client";
import { useState } from "react";
import { shortDate } from "@/lib/format";
import PageHead from "@/features/shell/PageHead";
import { ListSkeleton } from "@/features/shell/Skeleton";
import Stat from "@/features/dashboard/Stat";
import { BarChart, RingPanel } from "@/features/dashboard/charts";
import { countBy } from "@/features/dashboard/domain";
import { useCurrentProfile } from "@/features/auth/ProfileContext";
import { displayName } from "@/features/auth/displayName";
import { pastEvents, useMemberEvents, type MemberEvent } from "./data";
import Certificate from "./Certificate";
import RateModal from "./RateModal";
import { db } from "@/lib/supabase";

export default function History() {
  const me = useCurrentProfile();
  const { data, error, reload } = useMemberEvents();
  const [cert, setCert] = useState<{ event: MemberEvent; code: string } | null>(null);
  const [rating, setRating] = useState<MemberEvent | null>(null);
  // the code lets anyone check that the certificate is real
  const openCert = async (event: MemberEvent) => {
    const r = await db.rpc("member_certificate", { p_event: event.id });
    setCert({ event, code: r.error ? "" : (r.data as string) });
  };

  if (!data) return error ? <p className="ap-empty">Could not load your attendance.</p> : <ListSkeleton />;
  const past = pastEvents(data);
  const attended = past.filter((e) => e.checked_in_at);
  const excused = past.filter((e) => !e.checked_in_at && e.excuse_status === "approved").length;
  const byMonth = countBy(
    attended,
    (e) => new Date(`${e.date}T00:00:00`).toLocaleDateString(undefined, { month: "short", year: "numeric" }),
    6,
  );

  return (
    <>
      <PageHead title="My attendance" />
      <div className="ap-stats">
        <Stat value={past.length} label="Past events" accent="var(--cyan)" />
        <Stat value={attended.length} label="Attended" />
        <Stat value={past.length - attended.length - excused} label="Missed" accent="var(--coral)" />
        <Stat value={excused} label="Excused" accent="#ffe08a" />
      </div>
      <div className="ap-grid">
        <section className="ap-panel ap-span-4 ap-rate">
          <h2>Attendance rate</h2>
          <RingPanel value={attended.length} total={past.length} done="Attended" rest="Not attended" />
        </section>
        <section className="ap-panel ap-span-8">
          <h2>Attended by month</h2>
          {byMonth.length ? <BarChart data={byMonth} /> : <p className="ap-empty">Nothing yet.</p>}
        </section>
      </div>
      <section className="ap-panel">
        <h2>History</h2>
        {!past.length ? (
          <p className="ap-empty">Your past events will show here.</p>
        ) : (
          <ul className="ap-list">
            {past.map((e) => (
              <li key={e.id}>
                <div>
                  <b>{e.name}</b>
                  <br />
                  <small className="ap-muted">{[shortDate(e.date), e.venue_name].filter(Boolean).join(" · ")}</small>
                </div>
                <span
                  className={`ap-chip ${e.checked_in_at ? "on" : e.excuse_status === "approved" ? "pending" : "live-off"}`}
                >
                  {e.checked_in_at ? "Attended" : e.excuse_status === "approved" ? "Excused" : "Missed"}
                </span>
                {e.checked_in_at && (
                  <button className="sm btn-line" onClick={() => setRating(e)}>
                    {e.my_rating ? `Rated ${e.my_rating}/5` : "Rate"}
                  </button>
                )}
                {e.checked_in_at && (
                  <button className="sm btn-line" onClick={() => openCert(e)}>
                    Certificate
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
      {cert && (
        <Certificate
          name={me.full_name || displayName(me)}
          event={cert.event.name}
          date={cert.event.date}
          organizer={cert.event.organizer}
          code={cert.code}
          onClose={() => setCert(null)}
        />
      )}
      {rating && (
        <RateModal
          event={rating}
          onClose={(saved) => {
            setRating(null);
            if (saved) reload();
          }}
        />
      )}
    </>
  );
}
