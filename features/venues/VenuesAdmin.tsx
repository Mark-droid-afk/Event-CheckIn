"use client";
import { useState } from "react";
import { RULES, check, checkDate } from "@/lib/validation";
import { shortDate } from "@/lib/format";
import PageHead from "@/features/shell/PageHead";
import { ListSkeleton } from "@/features/shell/Skeleton";
import Stat from "@/features/dashboard/Stat";
import { useQuery } from "@/features/live/useQuery";
import { useConfirm } from "@/features/ui/ConfirmProvider";
import { todayISO } from "@/features/events/status";
import Field from "@/features/ui/Field";
import Modal from "@/features/ui/Modal";
import Icon from "@/features/ui/Icon";
import VenueImage from "./VenueImage";
import ImagePicker from "./ImagePicker";
import { addBlock, fetchBlocks, fetchVenues, removeBlock, removeVenue, saveVenue } from "./data/venueRepository";
import type { Venue } from "./domain";

function VenueModal({ venue, onClose }: { venue: Venue | null; onClose: (saved: boolean) => void }) {
  const confirm = useConfirm();
  const [name, setName] = useState(venue?.name ?? "");
  const [location, setLocation] = useState(venue?.location ?? "");
  const [capacity, setCapacity] = useState(venue?.capacity?.toString() ?? "");
  const [image, setImage] = useState(venue?.image_url ?? null);
  const [active, setActive] = useState(venue?.active ?? true);
  const [errs, setErrs] = useState<Record<string, string>>({});

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next = {
      name: check(name, RULES.eventName),
      location: check(location, RULES.extra),
      capacity: check(capacity, RULES.number),
    };
    setErrs(next);
    if (Object.values(next).some(Boolean)) return;
    if (
      !(await confirm({
        title: venue ? "Save place?" : "Add place?",
        message: `Save "${name.trim()}".`,
        action: "Save",
      }))
    )
      return;
    const problem = await saveVenue(venue?.id ?? null, {
      name: name.trim(),
      location: location.trim(),
      capacity: capacity ? Number(capacity) : null,
      image_url: image,
      active,
    });
    if (problem) return setErrs({ form: problem });
    onClose(true);
  };

  return (
    <Modal title={venue ? "Edit place" : "Add place"} onClose={() => onClose(false)} wide>
      <form onSubmit={submit} noValidate>
        <Field
          label="Name"
          value={name}
          onChange={setName}
          rule={RULES.eventName}
          error={errs.name}
          placeholder="University Gym"
        />
        <div className="ap-pair">
          <Field
            label="Where is it?"
            value={location}
            onChange={setLocation}
            rule={RULES.extra}
            error={errs.location}
            placeholder="Building A, ground floor"
          />
          <Field
            label="How many people fit"
            value={capacity}
            onChange={setCapacity}
            rule={RULES.number}
            error={errs.capacity}
            hint="Optional."
          />
        </div>
        <ImagePicker label="Picture of the place" value={image} onChange={setImage} />
        <label className="ap-check">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Can be booked and
          requested
        </label>
        {errs.form && (
          <p className="err" role="alert">
            {errs.form}
          </p>
        )}
        <div className="ap-modal-actions">
          <button type="button" className="btn btn-line" onClick={() => onClose(false)}>
            Cancel
          </button>
          <button className="btn dark">Save place</button>
        </div>
      </form>
    </Modal>
  );
}

export default function VenuesAdmin() {
  const confirm = useConfirm();
  const { data, error, reload } = useQuery(
    async () => {
      const [venues, blocks] = await Promise.all([fetchVenues(), fetchBlocks()]);
      return { venues, blocks };
    },
    ["venues", "venue_blocks"],
    "venues",
  );
  const [editing, setEditing] = useState<Venue | "new" | null>(null);
  const [blockVenue, setBlockVenue] = useState("");
  const [blockDate, setBlockDate] = useState("");
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState("");

  if (!data)
    return error ? <p className="ap-empty">Could not load places. Run the 004 database script.</p> : <ListSkeleton />;
  const { venues } = data;
  const upcoming = data.blocks.filter((b) => b.date >= todayISO());
  const nameOf = (id: string | null) => (id ? (venues.find((v) => v.id === id)?.name ?? "A place") : "All places");

  const remove = async (v: Venue) => {
    if (
      !(await confirm({
        title: "Delete place?",
        message: `"${v.name}" will be removed. Events there stay, without a place.`,
        action: "Delete",
        danger: true,
      }))
    )
      return;
    if (!(await removeVenue(v.id))) setMsg("Could not delete the place.");
    reload();
  };
  const block = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = checkDate(blockDate) || (reason ? check(reason, RULES.extra) : "");
    if (problem) return setMsg(problem);
    if (
      !(await confirm({
        title: "Block this day?",
        message: `${nameOf(blockVenue || null)} will be unavailable on ${blockDate}.`,
        action: "Block",
      }))
    )
      return;
    setMsg((await addBlock(blockVenue || null, blockDate, reason.trim())) ? "" : "Could not block that day.");
    setBlockDate("");
    setReason("");
    reload();
  };
  const unblock = async (id: string) => {
    if (!(await confirm({ title: "Open this day again?", message: "The place can be booked again.", action: "Open" })))
      return;
    await removeBlock(id);
    reload();
  };

  return (
    <>
      <PageHead title="Places">
        <button className="btn" onClick={() => setEditing("new")}>
          <Icon name="plus" size={18} />
          Add place
        </button>
      </PageHead>
      {editing && (
        <VenueModal
          venue={editing === "new" ? null : editing}
          onClose={(saved) => {
            setEditing(null);
            if (saved) reload();
          }}
        />
      )}

      <div className="ap-stats">
        <Stat value={venues.length} label="Places" accent="var(--cyan)" />
        <Stat value={venues.filter((v) => v.active).length} label="Bookable" />
        <Stat value={venues.filter((v) => v.image_url).length} label="With picture" accent="#d8b4fe" />
        <Stat value={upcoming.length} label="Blocked days" accent="var(--coral)" />
      </div>

      {!venues.length ? (
        <p className="ap-empty">No places yet. Press Add place.</p>
      ) : (
        <div className="ap-cards">
          {venues.map((v) => (
            <article className="ap-panel ap-card-item" key={v.id}>
              <VenueImage src={v.image_url} name={v.name} />
              <h3>{v.name}</h3>
              <p className="ap-muted">
                {v.location || "No location given"}
                {v.capacity ? ` · fits ${v.capacity}` : ""}
              </p>
              <span className={`ap-chip ${v.active ? "on" : "pending"}`}>{v.active ? "Bookable" : "Closed"}</span>
              <div className="ap-actions">
                <button className="sm btn-line" onClick={() => setEditing(v)}>
                  Edit
                </button>
                <button className="sm btn-line" onClick={() => remove(v)}>
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <section className="ap-panel ap-gap-top">
        <h2>Block a day</h2>
        <p className="ap-muted">Holidays, repairs, exams. Blocked days show as unavailable to members.</p>
        <form className="ap-toolbar" onSubmit={block} noValidate>
          <select aria-label="Place" value={blockVenue} onChange={(e) => setBlockVenue(e.target.value)}>
            <option value="">All places</option>
            {venues.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
          <input
            type="date"
            aria-label="Date"
            min={todayISO()}
            value={blockDate}
            onChange={(e) => setBlockDate(e.target.value)}
          />
          <input
            type="text"
            aria-label="Reason"
            placeholder="Reason (optional)"
            maxLength={60}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <button className="btn dark">Block day</button>
        </form>
        {msg && (
          <p className="err" role="alert">
            {msg}
          </p>
        )}
        {!upcoming.length ? (
          <p className="ap-empty">No blocked days coming up.</p>
        ) : (
          <ul className="ap-list">
            {upcoming.map((b) => (
              <li key={b.id}>
                <div>
                  <b>{shortDate(b.date)}</b>
                  <br />
                  <small className="ap-muted">
                    {nameOf(b.venue_id)}
                    {b.reason && ` · ${b.reason}`}
                  </small>
                </div>
                <button className="sm btn-line" onClick={() => unblock(b.id)}>
                  Open again
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
