"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { db, type Attendee, type EventRow } from "@/lib/supabase";
import Icon from "@/features/ui/Icon";
import PageHead from "@/features/shell/PageHead";
import { ListSkeleton } from "@/features/shell/Skeleton";
import Scanner from "@/features/checkin/Scanner";
import AddAttendees from "@/features/attendees/AddAttendees";
import AttendeeTable from "@/features/attendees/AttendeeTable";
import ReportView from "@/features/reports/ReportView";
import { exportCsv } from "@/features/reports/exportCsv";
import { summarize } from "@/features/reports/stats";
import { Ring } from "@/features/dashboard/charts";
import StatusChip from "./StatusChip";
import { eventStatus, formatLongDate } from "./status";

const TABS = [["scan", "Scan", "scan"], ["attendees", "Attendees", "users"], ["report", "Report", "chart"]] as const;
type Tab = (typeof TABS)[number][0];

export default function EventWorkspace({ id }: { id: string }) {
  const [event, setEvent] = useState<EventRow | null | undefined>();
  const [list, setList] = useState<Attendee[]>([]);
  const [tab, setTab] = useState<Tab>(() => (typeof window !== "undefined" && window.location.hash === "#attendees" ? "attendees" : "scan"));

  const loadList = useCallback(async () => {
    const r = await db.from("attendees").select().eq("event_id", id).order("name");
    if (!r.error) setList((r.data ?? []) as Attendee[]);
  }, [id]);

  useEffect(() => {
    db.from("events").select("id,name,date").eq("id", id).maybeSingle().then(r => setEvent((r.data as EventRow | null) ?? null));
    loadList();
    const timer = setInterval(() => { if (!document.hidden) loadList(); }, 5000);
    return () => clearInterval(timer);
  }, [id, loadList]);

  if (event === undefined) return <ListSkeleton rows={2} />;
  if (event === null) return <p className="ap-empty">That event was not found. <Link href="/dashboard/events">Back to events</Link></p>;

  const { total, present } = summarize(list);

  return (
    <>
      <Link href="/dashboard/events" className="ap-back"><Icon name="chevron" size={16} /> All events</Link>
      <PageHead title={event.name} note={formatLongDate(event.date)}>
        <StatusChip status={eventStatus(event.date)} />
        <button className="btn btn-line sm" onClick={() => exportCsv(list)} disabled={!list.length}><Icon name="csv" size={16} /> Export CSV</button>
      </PageHead>

      <div className="ap-sum">
        <Ring value={present} total={total} size={110} />
        <div><p className="ap-big">{present}<span className="ap-muted"> / {total}</span></p><p className="ap-muted">checked in</p></div>
      </div>

      <div className="ap-tabs" role="tablist">
        {TABS.map(([key, label, icon]) => (
          <button key={key} role="tab" aria-selected={tab === key} className={`ap-tab ${tab === key ? "on" : ""}`} onClick={() => setTab(key)}><Icon name={icon} size={18} />{label}</button>
        ))}
      </div>

      {tab === "scan" && (
        <div className="ap-split">
          <Scanner eventId={id} onDone={loadList} />
          <AddAttendees eventId={id} onDone={loadList} />
        </div>
      )}
      {tab === "attendees" && <AttendeeTable list={list} eventId={id} onChanged={loadList} />}
      {tab === "report" && <ReportView list={list} />}
    </>
  );
}