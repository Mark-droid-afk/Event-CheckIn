"use client";
import { useState } from "react";
import { RULES, check, clean } from "@/lib/validation";
import { useConfirm } from "@/features/ui/ConfirmProvider";
import EventFields from "./EventFields";
import { bookingError, checkEventForm, toRow, type EventForm } from "./domain/eventForm";
import { formatFields, parseFields, type EventDetail } from "./domain/event";
import { saveEvent, updateEvent } from "./data/eventRepository";

type Props = { event: EventDetail; onChanged: () => void };

export default function EventSettings({ event, onChanged }: Props) {
  const confirm = useConfirm();
  const [form, setForm] = useState<EventForm>(() => ({
    name: event.name,
    date: event.date,
    endDate: event.end_date ?? "",
    start: event.start_time?.slice(0, 5) ?? "",
    end: event.end_time?.slice(0, 5) ?? "",
    venueId: event.venue_id ?? "",
    capacity: event.capacity?.toString() ?? "",
    category: event.category ?? "",
    organizer: event.organizer ?? "",
    description: event.description ?? "",
    open: event.open_to_members ?? false,
  }));
  const [fields, setFields] = useState(formatFields(event.custom_fields));
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = checkEventForm(form);
    const next = { ...result.errs, fields: check(fields, RULES.fields) };
    setErrs(next);
    if (!result.ok || next.fields) return;
    if (!(await confirm({ title: "Save changes?", message: "Update the details of this event.", action: "Save" })))
      return;
    const problem = await saveEvent(event.id, { ...toRow(form), custom_fields: parseFields(fields) });
    setMsg(problem ? bookingError(problem, "Could not save.") : "Saved.");
    onChanged();
  };

  const toggleArchive = async () => {
    const word = event.archived ? "Restore" : "Archive";
    if (
      !(await confirm({
        title: `${word} this event?`,
        message: event.archived ? "It will show in your events again." : "It will be hidden and scanning will stop.",
        action: word,
      }))
    )
      return;
    const ok = await updateEvent(event.id, { archived: !event.archived });
    setMsg(ok ? "" : "Could not change the archive setting.");
    onChanged();
  };

  return (
    <form className="ap-panel" onSubmit={save} noValidate>
      <h2>Event details</h2>
      <EventFields form={form} errors={errs} onChange={(patch) => setForm((f) => ({ ...f, ...patch }))} />
      <label className="ap-extra">
        Custom fields (one per line)
        <textarea
          rows={4}
          value={fields}
          maxLength={RULES.fields.max}
          onChange={(e) => setFields(clean(e.target.value, RULES.fields))}
          placeholder={"Year level: 1, 2, 3, 4\nShirt size: S, M, L"}
        />
      </label>
      <p role="status">{msg}</p>
      <div className="ap-actions">
        <button className="btn dark">Save changes</button>
        <button type="button" className="btn btn-line" onClick={toggleArchive}>
          {event.archived ? "Restore event" : "Archive event"}
        </button>
      </div>
    </form>
  );
}
