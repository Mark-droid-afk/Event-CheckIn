"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { RULES, clean } from "@/lib/validation";
import { useConfirm } from "@/features/ui/ConfirmProvider";
import { removeEvent } from "./data/eventRepository";
import { removeAllAttendees } from "@/features/attendance/data/attendanceRepository";

type Props = { eventId: string; eventName: string; count: number; onChanged: () => void };

export default function DangerZone({ eventId, eventName, count, onChanged }: Props) {
  const confirm = useConfirm();
  const router = useRouter();
  const [typed, setTyped] = useState("");
  const [msg, setMsg] = useState("");

  const remove = async () => {
    if (
      !(await confirm({
        title: "Delete attendee data?",
        message: `All ${count} people and their check-ins will be removed.`,
        action: "Delete everyone",
        danger: true,
      }))
    )
      return;
    setMsg((await removeAllAttendees(eventId)) ? "Everyone was removed." : "Could not remove the data.");
    setTyped("");
    onChanged();
  };
  const destroy = async () => {
    if (
      !(await confirm({
        title: "Delete this event?",
        message: `"${eventName}", its sessions, people and check-ins will be gone for good.`,
        action: "Delete event",
        danger: true,
      }))
    )
      return;
    if (await removeEvent(eventId)) router.push("/dashboard/events");
    else setMsg("Could not delete the event.");
  };

  return (
    <section className="ap-panel ap-danger">
      <h2>Danger zone</h2>
      <p>Removes all {count} people and their check-ins from this event. This cannot be undone.</p>
      <label className="ap-extra">
        Type the event name to confirm
        <input
          value={typed}
          maxLength={RULES.eventName.max}
          onChange={(e) => setTyped(clean(e.target.value, RULES.eventName))}
          placeholder={eventName}
        />
      </label>
      <div className="ap-actions">
        <button className="sm danger" disabled={typed !== eventName || !count} onClick={remove}>
          Delete everyone
        </button>
        <button className="sm danger" disabled={typed !== eventName} onClick={destroy}>
          Delete event
        </button>
      </div>
      <p role="status">{msg}</p>
    </section>
  );
}
