"use client";
import { useCached } from "@/features/live/cache";
import { useCallback, useEffect, useState } from "react";
import Stat from "@/features/dashboard/Stat";
import { RingPanel } from "@/features/dashboard/charts";
import { useLive } from "@/features/live/useLive";
import ExportButton from "@/features/export/ExportButton";
import PageHead from "@/features/shell/PageHead";
import { ListSkeleton } from "@/features/shell/Skeleton";
import { BarChart } from "@/features/dashboard/charts";
import { todayISO } from "@/features/events/status";
import { byEvent, bySection, type Rate } from "./domain/compare";
import { fetchReportData } from "./data/reportRepository";

function RateTable({ title, rows }: { title: string; rows: Rate[] }) {
  return (
    <section className="ap-panel">
      <h2>{title}</h2>
      {!rows.length ? (
        <p className="ap-empty">No data yet.</p>
      ) : (
        <ul className="ap-list">
          {rows.map((r) => (
            <li key={r.key}>
              <div>{r.label}</div>
              <small>
                {r.present} / {r.total}
              </small>
              <b>{r.rate}%</b>
            </li>
          ))}
        </ul>
      )}
      <ExportButton
        label="Export table"
        disabled={!rows.length}
        report={() => ({
          title: `Attendance by ${title === "Events" ? "event" : "section"}`,
          description: "Past events only",
          columns: [
            { key: "label", label: title === "Events" ? "Event" : "Section", width: 36 },
            { key: "present", label: "Present", align: "right" },
            { key: "total", label: "Registered", align: "right" },
            { key: "rate", label: "Rate", align: "right" },
          ],
          rows: rows.map((r) => ({ label: r.label, present: r.present, total: r.total, rate: `${r.rate}%` })),
        })}
      />
    </section>
  );
}

export default function ReportsPage() {
  const [data, setData] = useCached<{ events: Rate[]; sections: Rate[] } | null>("reports", null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    fetchReportData()
      .then(({ events, attendees }) => {
        setData({ events: byEvent(events, attendees, todayISO()), sections: bySection(events, attendees, todayISO()) });
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  useLive(["events", "attendees"], load);

  if (failed && !data) return <p className="ap-empty">Could not load the reports.</p>;
  if (!data) return <ListSkeleton />;

  const present = data.events.reduce((sum, e) => sum + e.present, 0);
  const total = data.events.reduce((sum, e) => sum + e.total, 0);
  const average = data.events.length
    ? Math.round(data.events.reduce((sum, e) => sum + e.rate, 0) / data.events.length)
    : 0;

  return (
    <>
      <PageHead title="Reports">
        <button className="btn btn-line sm" onClick={() => window.print()}>
          Print or save as PDF
        </button>
      </PageHead>
      <div className="ap-stats">
        <Stat value={data.events.length} label="Past events" accent="var(--cyan)" />
        <Stat value={present} label="Total check-ins" />
        <Stat value={`${average}%`} label="Average rate" accent="var(--coral)" />
        <Stat value={data.sections[0]?.label ?? "-"} label="Best section" accent="#ffe08a" />
      </div>
      <div className="ap-grid">
        <section className="ap-panel ap-span-4">
          <h2>Overall attendance</h2>
          <RingPanel value={present} total={total} done="Attended" rest="Absent" />
        </section>
        <section className="ap-panel ap-span-8">
          <h2>Attendance by section (%)</h2>
          {data.sections.length ? (
            <BarChart unit="%" data={data.sections.slice(0, 8).map((r) => ({ label: r.label, value: r.rate }))} />
          ) : (
            <p className="ap-empty">No data yet.</p>
          )}
        </section>
      </div>
      <section className="ap-panel">
        <h2>Attendance trend (%)</h2>
        {data.events.length ? (
          <BarChart unit="%" data={data.events.slice(-10).map((e) => ({ label: e.label, value: e.rate }))} />
        ) : (
          <p className="ap-empty">No past events yet.</p>
        )}
      </section>
      <RateTable title="Events" rows={[...data.events].reverse()} />
      <RateTable title="Sections" rows={data.sections} />
    </>
  );
}
