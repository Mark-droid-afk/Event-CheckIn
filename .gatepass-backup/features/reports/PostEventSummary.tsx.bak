"use client";
import { downloadCsv } from "@/lib/download";
import type { AttendeeRow } from "@/features/attendance/domain/attendance";
import { arrivalsByHalfHour, summarize } from "./stats";

/** Summary for the chosen session, with the list of people who did not come. */
export default function PostEventSummary({ list }: { list: AttendeeRow[] }) {
  const { total, present, absent, walkIns } = summarize(list);
  const peak = arrivalsByHalfHour(list).sort((a, b) => b.value - a.value)[0];
  const noShows = list.filter(a => !a.checked_in_at);

  return (
    <section className="ap-panel">
      <h2>Summary</h2>
      <p>
        {present} of {total} attended, {absent} did not, {walkIns} walked in.
        {peak ? ` Busiest half hour: ${peak.label} (${peak.value} arrivals).` : " No arrivals yet."}
      </p>
      <div className="ap-actions">
        <button className="sm btn-line" onClick={() => window.print()}>Print or save as PDF</button>
        <button className="sm btn-line" disabled={!noShows.length}
          onClick={() => downloadCsv(noShows.map(a => ({ name: a.name, section: a.section })), "no-shows")}>
          Download no-shows
        </button>
      </div>
      <details>
        <summary>No-show list ({noShows.length})</summary>
        <ul className="ap-list ap-scroll">
          {noShows.map(a => <li key={a.id}><div>{a.name}</div><small>{a.section}</small></li>)}
        </ul>
      </details>
    </section>
  );
}
