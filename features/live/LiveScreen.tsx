"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useEventData } from "@/features/attendance/useEventData";
import { summarize } from "@/features/reports/stats";

/** Full-screen counter for a projector. */
export default function LiveScreen({ id }: { id: string }) {
  const { event, sessions, session, selectSession, rows, error } = useEventData(id);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const registered = rows.filter((a) => a.status === "registered");
  const { total, present } = summarize(registered);
  const latest = registered
    .filter((a) => a.checked_in_at)
    .sort((a, b) => b.checked_in_at!.localeCompare(a.checked_in_at!))
    .slice(0, 6);

  if (!mounted) return null;
  // drawn on <body> so the dashboard layout cannot clip it
  return createPortal(
    <div className="ap-live">
      <div className="ap-actions">
        <Link href={`/dashboard/events/${id}`} className="btn ghost">
          Exit
        </Link>
        <button className="btn ghost" onClick={() => document.documentElement.requestFullscreen?.()}>
          Full screen
        </button>
        {sessions.length > 1 &&
          sessions.map((s) => (
            <button
              key={s.id}
              className={`btn ${s.id === session?.id ? "" : "ghost"}`}
              onClick={() => selectSession(s.id)}
            >
              {s.name}
            </button>
          ))}
      </div>
      <h1>{event?.name ?? "Loading…"}</h1>
      <p className="ap-live-count">
        {present}
        <span> / {total}</span>
      </p>
      <p>checked in{error && ` · ${error}`}</p>
      <ul>
        {latest.map((a) => (
          <li key={a.id}>
            <b>{a.name}</b> {a.section}
          </li>
        ))}
      </ul>
    </div>,
    document.body,
  );
}
