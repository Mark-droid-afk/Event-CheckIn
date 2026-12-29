"use client";
import { useState } from "react";
import Link from "next/link";
import Icon from "@/features/ui/Icon";
import PageHead from "@/features/shell/PageHead";
import { ListSkeleton } from "@/features/shell/Skeleton";
import Scanner from "@/features/checkin/Scanner";
import AddAttendees from "@/features/attendees/AddAttendees";
import AttendeeTable from "@/features/attendees/AttendeeTable";
import ReportView from "@/features/reports/ReportView";
import ExportButton from "@/features/export/ExportButton";
import { attendeeReport } from "@/features/export/attendeeReport";
import { summarize } from "@/features/reports/stats";
import { Ring } from "@/features/dashboard/charts";
import { useEventData } from "@/features/attendance/useEventData";
import StatusChip from "./StatusChip";
import { timeRange } from "@/lib/format";
import { useRouter } from "next/navigation";
import { db } from "@/lib/supabase";
import { unwrap, useQuery } from "@/features/live/useQuery";
import NewEventModal from "./NewEventModal";
import { emptyForm } from "./domain/eventForm";
import Tasks from "@/features/eventextras/Tasks";
import PhotosRatings from "@/features/eventextras/PhotosRatings";
import EventTools from "@/features/eventextras/EventTools";
import EventSettings from "./EventSettings";
import SessionManager from "./SessionManager";
import DangerZone from "./DangerZone";
import { eventStatus, formatLongDate } from "./status";

const TABS = [
  ["scan", "Scan", "scan"],
  ["attendees", "Attendees", "users"],
  ["report", "Report", "chart"],
  ["tasks", "Tasks", "check"],
  ["photos", "Photos & ratings", "globe"],
  ["tools", "Tools", "grid"],
  ["settings", "Settings", "sliders"],
] as const;
type Tab = (typeof TABS)[number][0];
const ABOUT: Record<Tab, string> = {
  scan: "Scan a ticket or add people at the door.",
  attendees: "Everyone registered for this event.",
  report: "Arrivals, sections and the summary of this event.",
  tasks: "Give officers their jobs and tick them off.",
  photos: "Add event photos and read the ratings.",
  tools: "Poster check-in, fines, member list and email reminders.",
  settings: "Change the details, sessions or archive this event.",
};

export default function EventWorkspace({ id }: { id: string }) {
  const router = useRouter();
  const { event, sessions, session, selectSession, rows, error, reload } = useEventData(id);
  const [tab, setTab] = useState<Tab>(() =>
    typeof window !== "undefined" && window.location.hash === "#attendees" ? "attendees" : "scan",
  );

  const [copying, setCopying] = useState(false);
  const excused = new Set(
    (
      useQuery(
        () =>
          unwrap<{ member_id: string }[]>(
            db.from("excuses").select("member_id").eq("event_id", id).eq("status", "approved"),
          ),
        ["excuses"],
      ).data ?? []
    ).map((x) => x.member_id),
  );

  if (event === undefined) return error ? <p className="ap-empty">{error}</p> : <ListSkeleton rows={2} />;
  if (event === null)
    return (
      <p className="ap-empty">
        That event was not found. <Link href="/dashboard/events">Back to events</Link>
      </p>
    );
  if (!session) return <p className="ap-empty">This event has no session. Run the database script again.</p>;

  const registered = rows.filter((a) => a.status === "registered");
  const { total, present } = summarize(registered);
  const waiting = rows.length - registered.length;
  const full = event.capacity !== null && total >= event.capacity;

  return (
    <>
      <Link href="/dashboard/events" className="ap-back">
        <Icon name="chevron" size={16} /> All events
      </Link>
      <PageHead title={event.name} eyebrow={formatLongDate(event.date)}>
        <StatusChip status={eventStatus(event.date, undefined, event.end_date)} />
        <button className="btn btn-line sm" onClick={() => setCopying(true)}>
          Duplicate
        </button>
        <Link href={`/dashboard/events/${id}/live`} className="btn btn-line sm">
          Live screen
        </Link>
        <Link href={`/dashboard/events/${id}/print`} className="btn btn-line sm">
          Print QR / badges
        </Link>
        <ExportButton
          disabled={!rows.length}
          report={() => attendeeReport(rows, event.custom_fields, `${event.name} - ${session.name}`, excused)}
        />
      </PageHead>

      {error && (
        <p className="err" role="alert">
          {error}
        </p>
      )}
      {(event.category || event.description || event.start_time || event.organizer) && (
        <section className="ap-panel">
          <p>
            <b>
              {[event.category, timeRange(event.start_time, event.end_time), event.organizer && `by ${event.organizer}`]
                .filter(Boolean)
                .join(" · ")}
            </b>
          </p>
          {event.description && <p className="ap-muted">{event.description}</p>}
        </section>
      )}
      {sessions.length > 1 && (
        <div className="ap-filters" aria-label="Session">
          {sessions.map((s) => (
            <button
              key={s.id}
              className={`ap-tab ${s.id === session.id ? "on" : ""}`}
              onClick={() => selectSession(s.id)}
            >
              {s.name}
            </button>
          ))}
        </div>
      )}

      <div className="ap-sum">
        <Ring value={present} total={total} size={110} />
        <div>
          <p className="ap-big">
            {present}
            <span className="ap-muted"> / {total}</span>
          </p>
          <p className="ap-muted">
            checked in
            {event.capacity !== null && ` · capacity ${event.capacity}${full ? " (FULL)" : ""}`}
            {waiting > 0 && ` · ${waiting} waitlisted`}
          </p>
        </div>
      </div>

      <div className="ap-tabs" role="tablist">
        {TABS.map(([key, label, icon]) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            className={`ap-tab ${tab === key ? "on" : ""}`}
            onClick={() => setTab(key)}
          >
            <Icon name={icon} size={18} />
            {label}
          </button>
        ))}
      </div>

      <p className="ap-desc ap-tab-desc">{ABOUT[tab]}</p>

      {tab === "scan" &&
        (event.archived ? (
          <p className="ap-empty">This event is archived. Restore it in Settings to scan.</p>
        ) : (
          <div className="ap-split">
            <Scanner eventId={id} sessionId={session.id} people={rows} onDone={reload} />
            <AddAttendees
              eventId={id}
              sessionId={session.id}
              fields={event.custom_fields}
              existing={rows}
              onDone={reload}
            />
          </div>
        ))}
      {tab === "attendees" && (
        <AttendeeTable
          list={rows}
          eventId={id}
          sessionId={session.id}
          fields={event.custom_fields}
          onChanged={reload}
        />
      )}
      {tab === "report" && <ReportView list={registered} excused={excused} />}
      {tab === "tasks" && <Tasks eventId={id} />}
      {tab === "photos" && <PhotosRatings eventId={id} />}
      {tab === "tools" && <EventTools eventId={id} eventName={event.name} onFilled={reload} />}
      {copying && (
        <NewEventModal
          initial={{
            ...emptyForm(),
            name: event.name,
            start: event.start_time?.slice(0, 5) ?? "",
            end: event.end_time?.slice(0, 5) ?? "",
            venueId: event.venue_id ?? "",
            capacity: event.capacity?.toString() ?? "",
            category: event.category ?? "",
            organizer: event.organizer ?? "",
            description: event.description ?? "",
            open: event.open_to_members,
          }}
          onClose={() => setCopying(false)}
          onCreated={() => router.push("/dashboard/events")}
        />
      )}
      {tab === "settings" && (
        <div className="ap-columns">
          <EventSettings event={event} onChanged={reload} />
          <div>
            <SessionManager eventId={id} sessions={sessions} onChanged={reload} />
            <DangerZone eventId={id} eventName={event.name} count={rows.length} onChanged={reload} />
          </div>
        </div>
      )}
    </>
  );
}
