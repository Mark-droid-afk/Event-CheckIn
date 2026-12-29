"use client";
import { useCached } from "@/features/live/cache";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { Attendee } from "@/lib/supabase";
import { useLive } from "@/features/live/useLive";
import type { EventDetail, Session } from "@/features/events/domain/event";
import { fetchEvent, fetchSessions } from "@/features/events/data/eventRepository";
import { fetchAttendees, fetchCheckIns } from "./data/attendanceRepository";
import { toRows, type CheckIn } from "./domain/attendance";

const REFRESH_MS = 15_000; // realtime does the fast updates; this only covers a dropped connection

/** Everything one event page needs, refreshed every few seconds. */
export function useEventData(eventId: string) {
  const [event, setEvent] = useCached<EventDetail | null | undefined>(`event:${eventId}:event`, undefined);
  const [sessions, setSessions] = useCached<Session[]>(`event:${eventId}:sessions`, []);
  const [picked, setPicked] = useState("");
  const [attendees, setAttendees] = useCached<Attendee[]>(`event:${eventId}:attendees`, []);
  const [loaded, setLoaded] = useCached<{ sessionId: string; checkins: CheckIn[] }>(`event:${eventId}:loaded`, {
    sessionId: "",
    checkins: [],
  });
  const [error, setError] = useState("");

  const session = sessions.find((s) => s.id === picked) ?? sessions[0];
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
  }, [reload]);
  useLive(["events", "event_sessions", "attendees", "checkins"], reload, REFRESH_MS);

  // never show one session's check-ins under another session's name
  const rows = useMemo(
    () => toRows(attendees, loaded.sessionId === sessionId ? loaded.checkins : [], session?.late_after ?? null),
    [attendees, loaded, sessionId, session?.late_after],
  );

  return { event, sessions, session, selectSession: setPicked, rows, error, reload };
}
