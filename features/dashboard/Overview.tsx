"use client";
import Link from "next/link";
import PageHead from "@/features/shell/PageHead";
import { OverviewSkeleton } from "@/features/shell/Skeleton";
import StatusChip from "@/features/events/StatusChip";
import { eventStatus, todayISO } from "@/features/events/status";
import { useCurrentProfile } from "@/features/auth/ProfileContext";
import { displayName } from "@/features/auth/displayName";
import { BarChart, Ring } from "./charts";
import NameBanner from "./NameBanner";
import Stat from "./Stat";
import { useOverview } from "./useOverview";

const time = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

export default function Overview() {
  const { data, error } = useOverview();
  const profile = useCurrentProfile();
  const needsName = !profile.full_name && !profile.nickname;

  if (error) return <><PageHead title="Overview" /><p className="ap-empty">Could not load the overview. Check your connection and refresh.</p></>;
  if (!data) return <OverviewSkeleton />;

  const today = todayISO();
  const next = data.events.filter(e => e.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
  const attention = [
    data.feedbackWaiting > 0 && { href: "/dashboard/feedback", text: `${data.feedbackWaiting} feedback waiting for approval` },
    data.officersPending > 0 && { href: "/dashboard/officers", text: `${data.officersPending} officer account${data.officersPending > 1 ? "s" : ""} waiting` },
  ].filter(Boolean) as { href: string; text: string }[];

  return (
    <>
      <PageHead title={`Hello, ${displayName(profile)}`}>
        <Link href="/dashboard/events" className="btn">All events</Link>
      </PageHead>

      {needsName && <NameBanner />}

      <div className="ap-stats">
        <Stat value={data.events.length} label="Events" accent="var(--cyan)" />
        <Stat value={data.registered} label="Registered" />
        <Stat value={data.checkedIn} label="Checked in" accent="var(--coral)" />
      </div>

      <div className="ap-grid">
        <section className="ap-panel ap-span-8">
          <h2>Check-ins, last 7 days</h2>
          <BarChart data={data.week} />
        </section>
        <section className="ap-panel ap-span-4 ap-center">
          <h2>Attendance rate</h2>
          <Ring value={data.checkedIn} total={data.registered} size={140} />
          <p className="ap-muted">{data.checkedIn} of {data.registered} registered guests have checked in.</p>
        </section>
      </div>

      <div className="ap-grid">
        <section className="ap-panel ap-span-5">
          <h2>Up next</h2>
          {next.length ? (
            <ul className="ap-list">
              {next.map(e => (
                <li key={e.id}>
                  <Link href={`/dashboard/events/${e.id}`}><b>{e.name}</b><br /><small className="ap-muted">{e.date}</small></Link>
                  <StatusChip status={eventStatus(e.date, today)} />
                </li>
              ))}
            </ul>
          ) : <p className="ap-empty">No upcoming events. <Link href="/dashboard/events">Create one</Link></p>}
        </section>

        <section className="ap-panel ap-span-4">
          <h2>Latest check-ins</h2>
          {data.recent.length ? (
            <ul className="ap-list">
              {data.recent.map(r => <li key={r.id}><div><b>{r.name}</b><br /><small className="ap-muted">{r.event}</small></div><small>{time(r.at)}</small></li>)}
            </ul>
          ) : <p className="ap-empty">Nobody has checked in yet.</p>}
        </section>

        <section className="ap-panel ap-span-3">
          <h2>Needs you</h2>
          {attention.length
            ? <ul className="ap-list">{attention.map(a => <li key={a.href}><Link href={a.href}>{a.text}</Link></li>)}</ul>
            : <p className="ap-empty">All caught up.</p>}
        </section>
      </div>
    </>
  );
}