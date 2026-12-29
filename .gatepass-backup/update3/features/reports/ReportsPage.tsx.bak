"use client";
import { useEffect, useState } from "react";
import { downloadCsv } from "@/lib/download";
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
      {!rows.length ? <p className="ap-empty">No data yet.</p> : (
        <ul className="ap-list">
          {rows.map(r => <li key={r.key}><div>{r.label}</div><small>{r.present} / {r.total}</small><b>{r.rate}%</b></li>)}
        </ul>
      )}
      <button className="sm btn-line" disabled={!rows.length}
        onClick={() => downloadCsv(rows.map(({ label, present, total, rate }) => ({ name: label, present, total, rate })), title)}>
        Download CSV
      </button>
    </section>
  );
}

export default function ReportsPage() {
  const [data, setData] = useState<{ events: Rate[]; sections: Rate[] } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetchReportData()
      .then(({ events, attendees }) => setData({
        events: byEvent(events, attendees, todayISO()),
        sections: bySection(events, attendees, todayISO()),
      }))
      .catch(() => setFailed(true));
  }, []);

  if (failed) return <p className="ap-empty">Could not load the reports.</p>;
  if (!data) return <ListSkeleton />;

  return (
    <>
      <PageHead title="Reports" note="Compare events and sections">
        <button className="btn btn-line sm" onClick={() => window.print()}>Print or save as PDF</button>
      </PageHead>
      <section className="ap-panel">
        <h2>Attendance trend (%)</h2>
        {data.events.length
          ? <BarChart data={data.events.slice(-10).map(e => ({ label: e.label, value: e.rate }))} />
          : <p className="ap-empty">No past events yet.</p>}
      </section>
      <RateTable title="Events" rows={[...data.events].reverse()} />
      <RateTable title="Sections" rows={data.sections} />
    </>
  );
}
