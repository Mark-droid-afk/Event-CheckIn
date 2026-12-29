"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { db, type EventRow } from "@/lib/supabase";
import PageHead from "@/features/shell/PageHead";
import { todayISO } from "@/features/events/status";

/** The Scan shortcut: goes straight to today's event, or lets you choose. */
export default function ScanPicker() {
  const router = useRouter();
  const [events, setEvents] = useState<EventRow[] | null>(null);

  useEffect(() => {
    db.from("events")
      .select("id,name,date")
      .eq("date", todayISO())
      .eq("archived", false)
      .order("name")
      .then(({ data }) => {
        const today = (data ?? []) as EventRow[];
        if (today.length === 1) router.replace(`/dashboard/events/${today[0].id}`);
        else setEvents(today);
      });
  }, [router]);

  if (!events) return <p className="ap-empty">Looking for today's event…</p>;
  return (
    <>
      <PageHead title="Scan" />
      {!events.length ? (
        <p className="ap-empty">
          No event today. <Link href="/dashboard/events">See all events</Link>
        </p>
      ) : (
        <ul className="ap-list">
          {events.map((e) => (
            <li key={e.id}>
              <Link href={`/dashboard/events/${e.id}`}>{e.name}</Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
