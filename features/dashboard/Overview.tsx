"use client";
import Link from "next/link";
import PageHead from "@/features/shell/PageHead";
import { fetchAnnouncements } from "@/features/announcements/data";
import AnnouncementList from "@/features/announcements/AnnouncementList";
import { TabBar, TabView, useOverviewTab } from "./OverviewTabs";
import { longToday } from "@/features/shell/today";
import { OverviewSkeleton } from "@/features/shell/Skeleton";
import StatusChip from "@/features/events/StatusChip";
import { eventStatus, todayISO } from "@/features/events/status";
import { useQuery } from "@/features/live/useQuery";
import { db } from "@/lib/supabase";
import { useCurrentProfile } from "@/features/auth/ProfileContext";
import { displayName } from "@/features/auth/displayName";
import { BarChart, RingPanel } from "./charts";
import NameBanner from "./NameBanner";
import { MyTasks } from "@/features/eventextras/Tasks";
import Stat from "./Stat";
import { useOverview } from "./useOverview";
import { useState } from "react";
import { buildOverview } from "./domain";
import { NO_FILTERS, applyFilters, bounds } from "./filters";
import FilterBar from "./FilterBar";
import ExportButton from "@/features/export/ExportButton";
import { shortDate } from "@/lib/format";

const time = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

export default function Overview() {
  const tab = useOverviewTab();
  const news = useQuery(fetchAnnouncements, ["announcements"], "news");
  const { raw, error } = useOverview();
  const [filters, setFilters] = useState(NO_FILTERS);
  const profile = useCurrentProfile();
  const waiting = useQuery(
    async () => {
      const count = async (table: string) =>
        (await db.from(table).select("id", { count: "exact", head: true }).eq("status", "pending")).count ?? 0;
      return { requests: await count("event_requests"), excuses: await count("excuses") };
    },
    ["event_requests", "excuses"],
    "waiting",
  ).data;
  const needsName = !profile.full_name && !profile.nickname;

  if (tab !== "overview")
    return (
      <>
        <PageHead title={`Hello, ${displayName(profile)}`} eyebrow={longToday()} />
        <TabBar tab={tab} />
        <TabView tab={tab} />
      </>
    );

  if (error && !raw)
    return (
      <>
        <PageHead title="Overview" />
        <p className="ap-empty">Could not load the overview. Check your connection and refresh.</p>
      </>
    );
  if (!raw) return <OverviewSkeleton />;

  const picked = applyFilters(raw.events, raw.people, filters);
  const end = bounds(filters)[1];
  const weekEnd = end && end < todayISO() ? Date.parse(`${end}T12:00:00`) : Date.now();
  const data = buildOverview(picked.events, picked.people, raw.feedback, raw.officers, weekEnd);
  const see = (...groups: string[]) => filters.show === "all" || groups.includes(filters.show);

  const today = todayISO();
  const next = data.events
    .filter((e) => !e.archived && e.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 4);
  const attention = [
    !!waiting?.requests && {
      href: "/dashboard/requests",
      text: `${waiting.requests} event request${waiting.requests > 1 ? "s" : ""} waiting`,
    },
    !!waiting?.excuses && {
      href: "/dashboard/excuses",
      text: `${waiting.excuses} excuse letter${waiting.excuses > 1 ? "s" : ""} waiting`,
    },
    data.feedbackWaiting > 0 && {
      href: "/dashboard/feedback",
      text: `${data.feedbackWaiting} feedback waiting for approval`,
    },
    data.officersPending > 0 && {
      href: "/dashboard/officers",
      text: `${data.officersPending} officer account${data.officersPending > 1 ? "s" : ""} waiting`,
    },
  ].filter(Boolean) as { href: string; text: string }[];

  return (
    <>
      <PageHead title={`Hello, ${displayName(profile)}`} eyebrow={longToday()}>
        <ExportButton
          className="btn btn-line"
          disabled={!picked.events.length}
          report={() => ({
            title: "Attendance overview",
            description: "Events that match the chosen filters",
            meta: [
              ["Registered", data.registered],
              ["Checked in", data.checkedIn],
              ["Section", filters.section || "All"],
            ],
            columns: [
              { key: "name", label: "Event", width: 32 },
              { key: "date", label: "Date", width: 16 },
              { key: "category", label: "Category", width: 16 },
              { key: "registered", label: "Registered", align: "right" },
              { key: "present", label: "Checked in", align: "right" },
            ],
            rows: [...picked.events]
              .sort((a, b) => a.date.localeCompare(b.date))
              .map((e) => {
                const mine = picked.people.filter((p) => p.event_id === e.id);
                return {
                  name: e.name,
                  date: shortDate(e.date),
                  category: e.category ?? "",
                  registered: mine.filter((p) => p.status === "registered").length,
                  present: mine.filter((p) => p.checked_in_at).length,
                };
              }),
          })}
        />
        <Link href="/dashboard/events" className="btn">
          All events
        </Link>
      </PageHead>

      <TabBar tab={tab} />
      {needsName && <NameBanner />}
      <MyTasks />

      <FilterBar value={filters} events={raw.events} people={raw.people} onChange={setFilters} />

      <div className="ap-stats">
        <Stat value={data.events.length} label="Events" accent="var(--cyan)" />
        <Stat value={data.registered} label="Registered" />
        <Stat value={data.checkedIn} label="Checked in" accent="var(--coral)" />
        <Stat value={data.todayCheckIns} label="Check-ins today" accent="#ffe08a" />
        <Stat value={data.waitlisted} label="Waitlisted" accent="#d8b4fe" />
      </div>

      {see("attendance") && (
        <div className="ap-grid">
          <section className="ap-panel ap-span-8">
            <h2>
              {weekEnd < Date.now() - 86_400_000 ? `Check-ins, 7 days to ${shortDate(end)}` : "Check-ins, last 7 days"}
            </h2>
            <BarChart data={data.week} />
          </section>
          <section className="ap-panel ap-span-4 ap-rate">
            <h2>Attendance rate</h2>
            <RingPanel value={data.checkedIn} total={data.registered} done="Checked in" rest="Not yet" />
          </section>
        </div>
      )}

      {see("attendance", "events") && (
        <div className="ap-grid">
          <section className="ap-panel ap-span-4">
            <h2>Events by status</h2>
            <BarChart data={data.statuses} />
          </section>
          <section className="ap-panel ap-span-4">
            <h2>Top sections</h2>
            {data.sections.length ? <BarChart data={data.sections} /> : <p className="ap-empty">No check-ins yet.</p>}
          </section>
          <section className="ap-panel ap-span-4">
            <h2>Busiest events</h2>
            {data.topEvents.length ? <BarChart data={data.topEvents} /> : <p className="ap-empty">No check-ins yet.</p>}
          </section>
        </div>
      )}

      {see("events", "activity") && (
        <div className="ap-grid">
          <section className="ap-panel ap-span-5">
            <h2>Up next</h2>
            {next.length ? (
              <ul className="ap-list">
                {next.map((e) => (
                  <li key={e.id}>
                    <Link href={`/dashboard/events/${e.id}`}>
                      <b>{e.name}</b>
                      <br />
                      <small className="ap-muted">{e.date}</small>
                    </Link>
                    <StatusChip status={eventStatus(e.date, today)} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="ap-empty">
                No upcoming events. <Link href="/dashboard/events">Create one</Link>
              </p>
            )}
          </section>

          <section className="ap-panel ap-span-4">
            <h2>Latest check-ins</h2>
            {data.recent.length ? (
              <ul className="ap-list">
                {data.recent.map((r) => (
                  <li key={r.id}>
                    <div>
                      <b>{r.name}</b>
                      <br />
                      <small className="ap-muted">{r.event}</small>
                    </div>
                    <small>{time(r.at)}</small>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="ap-empty">Nobody has checked in yet.</p>
            )}
          </section>

          <section className="ap-panel ap-span-3">
            <h2>Needs you</h2>
            {attention.length ? (
              <ul className="ap-list">
                {attention.map((a) => (
                  <li key={a.href}>
                    <Link href={a.href}>{a.text}</Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="ap-empty">All caught up.</p>
            )}
          </section>
        </div>
      )}

      <section className="ap-panel">
        <div className="ap-panel-head">
          <h2>Announcements</h2>
          <Link href="/dashboard/announcements" className="ap-linkbtn">
            See more
          </Link>
        </div>
        <AnnouncementList items={(news.data ?? []).slice(0, 3)} />
      </section>
    </>
  );
}
