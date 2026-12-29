"use client";
import ExportButton from "@/features/export/ExportButton";
import type { AttendeeRow } from "@/features/attendance/domain/attendance";
import { arrivalsByHalfHour, summarize } from "./stats";

/** Summary for the chosen session, with the list of people who did not come. */
export default function PostEventSummary({ list, excused }: { list: AttendeeRow[]; excused: Set<string> }) {
  const { total, present, absent, walkIns } = summarize(list);
  const peak = arrivalsByHalfHour(list).sort((a, b) => b.value - a.value)[0];
  const missing = list.filter((a) => !a.checked_in_at);
  const noShows = missing.filter((a) => !(a.member_id && excused.has(a.member_id)));
  const excusedCount = missing.length - noShows.length;

  return (
    <section className="ap-panel">
      <h2>Summary</h2>
      <p>
        {present} of {total} attended, {absent} did not ({excusedCount} excused), {walkIns} walked in.
        {peak ? ` Busiest half hour: ${peak.label} (${peak.value} arrivals).` : " No arrivals yet."}
      </p>
      <div className="ap-actions">
        <ExportButton
          label="Export no-shows"
          disabled={!noShows.length}
          report={() => ({
            title: "No-show list",
            description: "Registered participants who did not attend (excused ones left out)",
            columns: [
              { key: "no", label: "No.", width: 16, align: "right" },
              { key: "name", label: "Name", width: 34 },
              { key: "section", label: "Section", width: 20 },
              { key: "sign", label: "Signature", width: 26 },
            ],
            rows: noShows.map((a, i) => ({ no: i + 1, name: a.name, section: a.section, sign: "" })),
          })}
        />
      </div>
      <details>
        <summary>No-show list ({noShows.length})</summary>
        <ul className="ap-list ap-scroll">
          {noShows.map((a) => (
            <li key={a.id}>
              <div>{a.name}</div>
              <small>{a.section}</small>
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
