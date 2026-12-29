import type { AttendeeRow } from "@/features/attendance/domain/attendance";
import { BarChart } from "@/features/dashboard/charts";
import Stat from "@/features/dashboard/Stat";
import PostEventSummary from "./PostEventSummary";
import { arrivalsByHalfHour, presentBySection, summarize } from "./stats";

export default function ReportView({ list, excused }: { list: AttendeeRow[]; excused: Set<string> }) {
  const { total, present, absent, walkIns } = summarize(list);
  const arrivals = arrivalsByHalfHour(list);
  const sections = presentBySection(list);
  const late = list.filter((a) => a.late).length;
  const left = list.filter((a) => a.time_out).length;
  const rate = total ? Math.round((present / total) * 100) : 0;

  return (
    <>
      <PostEventSummary list={list} excused={excused} />
      <div className="ap-stats">
        <Stat value={present} label="Present" />
        <Stat value={absent} label="Not yet" accent="var(--cyan)" />
        <Stat value={walkIns} label="Walk-ins" accent="#ffe08a" />
        <Stat value={late} label="Late" accent="var(--coral)" />
        <Stat value={left} label="Timed out" accent="var(--cyan)" />
        <Stat value={`${rate}%`} label="Attendance rate" accent="var(--coral)" />
      </div>
      <div className="ap-grid">
        <section className="ap-panel ap-span-7">
          <h2>Arrivals by time</h2>
          {arrivals.length ? (
            <BarChart data={arrivals} />
          ) : (
            <p className="ap-empty">Arrivals show up here once people check in.</p>
          )}
        </section>
        <section className="ap-panel ap-span-5">
          <h2>Present by section</h2>
          {sections.length ? <BarChart data={sections} /> : <p className="ap-empty">No check-ins yet.</p>}
        </section>
      </div>
    </>
  );
}
