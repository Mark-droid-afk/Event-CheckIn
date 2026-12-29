"use client";
import { useState } from "react";
import { RULES, check, checkDate } from "@/lib/validation";
import Field from "@/features/ui/Field";
import { formatFields, parseFields, type EventDetail } from "./domain/event";
import { updateEvent } from "./data/eventRepository";

type Props = { event: EventDetail; onChanged: () => void };

export default function EventSettings({ event, onChanged }: Props) {
  const [name, setName] = useState(event.name);
  const [date, setDate] = useState(event.date);
  const [capacity, setCapacity] = useState(event.capacity?.toString() ?? "");
  const [fields, setFields] = useState(formatFields(event.custom_fields));
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const next = {
      name: check(name, RULES.eventName),
      date: checkDate(date),
      capacity: capacity && !/^[1-9]\d{0,4}$/.test(capacity) ? "Enter a number from 1 to 99999, or leave empty." : "",
    };
    setErrs(next);
    if (next.name || next.date || next.capacity) return;
    const ok = await updateEvent(event.id, {
      name: name.trim(),
      date,
      capacity: capacity ? Number(capacity) : null,
      custom_fields: parseFields(fields),
    });
    setMsg(ok ? "Saved." : "Could not save.");
    onChanged();
  };

  const toggleArchive = async () => {
    const ok = await updateEvent(event.id, { archived: !event.archived });
    setMsg(ok ? "" : "Could not change the archive setting.");
    onChanged();
  };

  return (
    <form className="ap-panel" onSubmit={save} noValidate>
      <h2>Event details</h2>
      <Field label="Event name" value={name} onChange={setName} rule={RULES.eventName} error={errs.name} />
      <div className="ap-pair">
        <Field label="Date" type="date" value={date} onChange={setDate} error={errs.date} />
        <Field label="Capacity" value={capacity} onChange={setCapacity} error={errs.capacity} hint="Empty means no limit." />
      </div>
      <label className="ap-extra">Custom fields (one per line)
        <textarea rows={4} value={fields} onChange={e => setFields(e.target.value)} placeholder={"Year level: 1, 2, 3, 4\nShirt size: S, M, L"} />
      </label>
      <p role="status">{msg}</p>
      <div className="ap-actions">
        <button className="btn dark">Save changes</button>
        <button type="button" className="btn btn-line" onClick={toggleArchive}>{event.archived ? "Restore event" : "Archive event"}</button>
      </div>
    </form>
  );
}
