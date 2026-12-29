"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Attendee } from "@/lib/supabase";
import type { EventDetail, Session } from "@/features/events/domain/event";
import { fetchEvent, fetchSessions } from "@/features/events/data/eventRepository";
import { fetchAttendees, fetchCheckIns, watchAttendance } from "./data/attendanceRepository";
import { toRows, type CheckIn } from "./domain/attendance";

const REFRESH_MS = 5000;

/** Everything one event page needs, refreshed every few seconds. */
export function useEventData(eventId: string) {
  const [event, setEvent] = useState<EventDetail | null>();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [picked, setPicked] = useState("");
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const [loaded, setLoaded] = useState<{ sessionId: string; checkins: CheckIn[] }>({ sessionId: "", checkins: [] });
  const [error, setError] = useState("");

  const session = sessions.find(s => s.id === picked) ?? sessions[0];
  const sessionId = session?.id ?? "";

  const reload = useCallback(async () => {
    try {
      const [ev, ses, att, checkins] = await Promise.all([
        fetchEvent(eventId),
        fetchSessions(eventId),
        fetchAttendees(eventId),
        sessionId ? fetchCheckIns(sessionId) : Promise.resolve([]),
      ]);
      setEvent(ev);
      setSessions(ses);
      setAttendees(att);
      setLoaded({ sessionId, checkins });
      setError("");
    } catch {
      setError("Could not load the latest data. Check the connection and that the database script was run.");
    }
  }, [eventId, sessionId]);

  useEffect(() => {
    reload();
    const timer = setInterval(() => { if (!document.hidden) reload(); }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [reload]);

  // instant updates from other devices; the timer above is the backup
  const latestReload = useRef(reload);
  latestReload.current = reload;
  useEffect(() => {
    let wait: ReturnType<typeof setTimeout> | undefined;
    const stop = watchAttendance(eventId, () => {
      clearTimeout(wait); // a CSV import sends many changes at once
      wait = setTimeout(() => latestReload.current(), 300);
    });
    return () => { clearTimeout(wait); stop(); };
  }, [eventId]);

  // never show one session's check-ins under another session's name
  const rows = useMemo(
    () => toRows(attendees, loaded.sessionId === sessionId ? loaded.checkins : [], session?.late_after ?? null),
    [attendees, loaded, sessionId, session?.late_after],
  );

  return { event, sessions, session, selectSession: setPicked, rows, error, reload };
}
