"use client";
import { useState } from "react";
import { removeAllAttendees } from "@/features/attendance/data/attendanceRepository";

type Props = { eventId: string; eventName: string; count: number; onChanged: () => void };

export default function DangerZone({ eventId, eventName, count, onChanged }: Props) {
  const [typed, setTyped] = useState("");
  const [msg, setMsg] = useState("");

  const remove = async () => {
    setMsg((await removeAllAttendees(eventId)) ? "Everyone was removed." : "Could not remove the data.");
    setTyped("");
    onChanged();
  };

  return (
    <section className="ap-panel ap-danger">
      <h2>Delete attendee data</h2>
      <p>Removes all {count} people and their check-ins from this event. This cannot be undone.</p>
      <label className="ap-extra">Type the event name to confirm
        <input value={typed} onChange={e => setTyped(e.target.value)} placeholder={eventName} />
      </label>
      <button className="sm danger" disabled={typed !== eventName || !count} onClick={remove}>Delete everyone</button>
      <p role="status">{msg}</p>
    </section>
  );
}
