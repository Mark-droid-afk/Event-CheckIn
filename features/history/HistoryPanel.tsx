"use client";
import { useEffect, useState } from "react";
import { db } from "@/lib/supabase";

type Visit = { checked_in_at: string | null; status: string; events: { name: string; date: string } };

/** Every event this person is listed in. People are matched by name and section. */
export default function HistoryPanel({ name, section }: { name: string; section: string }) {
  const [visits, setVisits] = useState<Visit[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    db.from("attendees")
      .select("checked_in_at,status,events(name,date)")
      .eq("name", name)
      .eq("section", section)
      .then(({ data, error }) => {
        if (error) return setFailed(true);
        const found = data as unknown as Visit[];
        setVisits(found.sort((a, b) => b.events.date.localeCompare(a.events.date)));
      });
  }, [name, section]);

  if (failed) return <p className="err">Could not load the history.</p>;
  if (!visits) return <p className="ap-muted">Loading history…</p>;
  return (
    <ul className="ap-list ap-preview">
      {visits.map((v, i) => (
        <li key={i}>
          <div>
            {v.events.name} <small className="ap-muted">{v.events.date}</small>
          </div>
          <span className={`ap-chip ${v.checked_in_at ? "on" : ""}`}>
            {v.checked_in_at ? "Attended" : v.status === "waitlisted" ? "Waitlist" : "Not attended"}
          </span>
        </li>
      ))}
    </ul>
  );
}
