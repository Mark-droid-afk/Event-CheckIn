import type { EventStatus } from "./status";

const LABEL: Record<EventStatus, string> = { upcoming: "Upcoming", live: "Today", finished: "Finished" };

export default function StatusChip({ status }: { status: EventStatus }) {
  return <span className={`ap-chip ${status}`}>{LABEL[status]}</span>;
}
