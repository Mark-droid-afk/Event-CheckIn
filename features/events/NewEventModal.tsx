"use client";
import { useState } from "react";
import { db } from "@/lib/supabase";
import Modal from "@/features/ui/Modal";
import { useConfirm } from "@/features/ui/ConfirmProvider";
import EventFields from "./EventFields";
import {
  bookingError,
  checkEventForm,
  emptyForm,
  repeatForm,
  toRow,
  type EventForm,
  type Repeat,
} from "./domain/eventForm";

type Props = { date?: string; initial?: EventForm; onClose: () => void; onCreated: () => void };

export default function NewEventModal({ date, initial, onClose, onCreated }: Props) {
  const confirm = useConfirm();
  const [form, setForm] = useState(() => initial ?? emptyForm(date));
  const [repeat, setRepeat] = useState<Repeat>("none");
  const [times, setTimes] = useState("4");
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = checkEventForm(form);
    setErrs(result.errs);
    if (!result.ok) return;
    const list = repeatForm(form, repeat, Number(times) || 1);
    if (
      !(await confirm({
        title: "Create event?",
        message:
          list.length > 1
            ? `Create ${list.length} events named "${form.name.trim()}".`
            : `Create "${form.name.trim()}" on ${form.date}.`,
        action: "Create",
      }))
    )
      return;
    setBusy(true);
    const failed: string[] = [];
    let last = "";
    for (const item of list) {
      const r = await db.from("events").insert(toRow(item));
      if (r.error) {
        failed.push(item.date);
        last = r.error.message;
      }
    }
    setBusy(false);
    if (failed.length === list.length) return setErrs({ form: bookingError(last, "Could not create the event.") });
    if (failed.length)
      await confirm({
        title: "Some dates were skipped",
        message: `Not created: ${failed.join(", ")}. ${bookingError(last, "")}`,
        action: "OK",
      });
    onCreated();
  };

  return (
    <Modal title="New event" onClose={onClose} wide>
      <form onSubmit={submit} noValidate>
        <EventFields form={form} errors={errs} onChange={(patch) => setForm((f) => ({ ...f, ...patch }))} />
        <div className="ap-pair">
          <label className="ap-extra">
            Repeat
            <select value={repeat} onChange={(e) => setRepeat(e.target.value as Repeat)}>
              <option value="none">Does not repeat</option>
              <option value="weekly">Every week</option>
              <option value="monthly">Every month</option>
            </select>
          </label>
          {repeat !== "none" && (
            <label className="ap-extra">
              How many times (up to 12)
              <input type="number" min={2} max={12} value={times} onChange={(e) => setTimes(e.target.value)} />
            </label>
          )}
        </div>
        {errs.form && (
          <p className="err" role="alert">
            {errs.form}
          </p>
        )}
        <div className="ap-modal-actions">
          <button type="button" className="btn btn-line" onClick={onClose}>
            Cancel
          </button>
          <button className="btn dark" disabled={busy}>
            {busy ? "Creating…" : "Create event"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
