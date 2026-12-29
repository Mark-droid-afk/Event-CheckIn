"use client";
import Icon from "@/features/ui/Icon";
import { todayISO } from "@/features/events/status";
import { dayState, monthDays, type Booking } from "./domain";

type Month = { year: number; month: number };
export const thisMonth = (): Month => ({ year: new Date().getFullYear(), month: new Date().getMonth() });

type Props = {
  value: Month;
  onMonth: (m: Month) => void;
  bookings: Booking[];
  venueIds: string[];
  selected: string;
  onSelect: (day: string) => void;
};

const LABEL = { free: "available", some: "partly booked", full: "unavailable" };

export default function MonthCalendar({ value, onMonth, bookings, venueIds, selected, onSelect }: Props) {
  const move = (step: number) => {
    const d = new Date(value.year, value.month + step, 1);
    onMonth({ year: d.getFullYear(), month: d.getMonth() });
  };
  const today = todayISO();
  const title = new Date(value.year, value.month, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" });

  return (
    <div className="ap-cal">
      <div className="ap-cal-head">
        <button type="button" className="ap-tool" onClick={() => move(-1)} aria-label="Previous month">
          <Icon name="chevron" size={18} />
        </button>
        <h3>{title}</h3>
        <button type="button" className="ap-tool ap-flip" onClick={() => move(1)} aria-label="Next month">
          <Icon name="chevron" size={18} />
        </button>
      </div>
      <div className="ap-cal-grid">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <span className="ap-cal-dow" key={d}>
            {d}
          </span>
        ))}
        {monthDays(value.year, value.month).map((day, i) => {
          if (!day) return <span key={`pad-${i}`} />;
          const list = bookings.filter((b) => b.day === day);
          const state = dayState(list, venueIds);
          return (
            <button
              type="button"
              key={day}
              onClick={() => onSelect(day)}
              aria-pressed={selected === day}
              aria-label={`${day}, ${LABEL[state]}`}
              className={`ap-day ${state} ${selected === day ? "sel" : ""} ${day === today ? "today" : ""} ${day < today ? "past" : ""}`}
            >
              <b>{Number(day.slice(8))}</b>
              {list.length > 0 && <small>{list.length} booked</small>}
            </button>
          );
        })}
      </div>
      <ul className="ap-cal-key">
        <li>
          <i className="free" />
          Available
        </li>
        <li>
          <i className="some" />
          Partly booked
        </li>
        <li>
          <i className="full" />
          Unavailable
        </li>
      </ul>
    </div>
  );
}
