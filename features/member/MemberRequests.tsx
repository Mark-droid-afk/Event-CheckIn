"use client";
import { useEffect, useState } from "react";
import { db } from "@/lib/supabase";
import { RULES, check, checkDate, clean } from "@/lib/validation";
import PageHead from "@/features/shell/PageHead";
import { ListSkeleton } from "@/features/shell/Skeleton";
import { useQuery } from "@/features/live/useQuery";
import { useConfirm } from "@/features/ui/ConfirmProvider";
import { useCurrentProfile } from "@/features/auth/ProfileContext";
import { todayISO } from "@/features/events/status";
import { CATEGORIES } from "@/features/events/domain/eventForm";
import { fetchVenues } from "@/features/venues/data/venueRepository";
import ImagePicker from "@/features/venues/ImagePicker";
import Field from "@/features/ui/Field";
import Modal from "@/features/ui/Modal";
import Icon from "@/features/ui/Icon";
import { fetchMyRequests } from "@/features/requests/data";
import RequestCard from "@/features/requests/RequestCard";
import type { Venue } from "@/features/venues/domain";
import { fetchBookings } from "./data";

type Start = { venueId: string; date: string };

function RequestModal({ venues, start, onClose }: { venues: Venue[]; start: Start; onClose: (sent: boolean) => void }) {
  const confirm = useConfirm();
  const [f, setF] = useState({
    title: "",
    category: "",
    date: start.date,
    from: "",
    to: "",
    venueId: start.venueId,
    venueName: "",
    expected: "",
    description: "",
  });
  const [photo, setPhoto] = useState<string | null>(null);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const set = (patch: Partial<typeof f>) => setF((v) => ({ ...v, ...patch }));
  const venue = venues.find((v) => v.id === f.venueId);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {
      title: check(f.title, RULES.eventName),
      date: checkDate(f.date) || (f.date < todayISO() ? "Pick today or later." : ""),
      to: f.from && f.to && f.to <= f.from ? "Must be after the start time." : "",
      expected: check(f.expected, RULES.number),
      venueName: !f.venueId && f.venueName ? check(f.venueName, RULES.eventName) : "",
      description: f.description.trim().length < 10 ? "Tell the officers a bit more (10 characters or more)." : "",
    };
    setErrs(next);
    if (Object.values(next).some(Boolean)) return;
    if (f.venueId) {
      const day = await fetchBookings(f.date, f.date).catch(() => []);
      if (day.some((b) => b.venueId === f.venueId || (b.blocked && b.venueId === null)))
        return setErrs({ form: "That place is already taken on this date." });
    }
    if (!(await confirm({ title: "Send request?", message: "The officers will review it.", action: "Send" }))) return;
    const r = await db.from("event_requests").insert({
      title: f.title.trim(),
      category: f.category,
      description: f.description.trim(),
      date: f.date,
      start_time: f.from || null,
      end_time: f.to || null,
      venue_id: f.venueId || null,
      venue_name: f.venueId ? "" : f.venueName.trim(),
      expected: f.expected ? Number(f.expected) : null,
      photo_url: photo,
    });
    if (r.error) return setErrs({ form: "Could not send your request." });
    onClose(true);
  };

  return (
    <Modal title="Request an event" onClose={() => onClose(false)} wide>
      <form onSubmit={submit} noValidate>
        <Field
          label="What is the event?"
          value={f.title}
          onChange={(title) => set({ title })}
          rule={RULES.eventName}
          error={errs.title}
          placeholder="Coding night"
        />
        <div className="ap-pair">
          <label className="ap-extra">
            Category
            <select value={f.category} onChange={(e) => set({ category: e.target.value })}>
              <option value="">Choose one</option>
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <Field label="Date" type="date" value={f.date} onChange={(date) => set({ date })} error={errs.date} />
        </div>
        <div className="ap-pair">
          <Field label="Starts" type="time" value={f.from} onChange={(from) => set({ from })} />
          <Field label="Ends" type="time" value={f.to} onChange={(to) => set({ to })} error={errs.to} />
        </div>
        <div className="ap-pair">
          <label className="ap-extra">
            Place
            <select value={f.venueId} onChange={(e) => set({ venueId: e.target.value })}>
              <option value="">Somewhere else</option>
              {venues.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </label>
          <Field
            label="How many people"
            value={f.expected}
            onChange={(expected) => set({ expected })}
            rule={RULES.number}
            error={errs.expected}
          />
        </div>
        {!venue && (
          <Field
            label="Name of the place"
            value={f.venueName}
            onChange={(venueName) => set({ venueName })}
            rule={RULES.eventName}
            error={errs.venueName}
            placeholder="Barangay covered court"
          />
        )}
        <ImagePicker
          label={venue?.image_url ? "Your own picture (optional)" : "Picture of the place (optional)"}
          value={photo}
          onChange={setPhoto}
        />
        <label className="ap-extra">
          Why should we hold it?
          <textarea
            rows={3}
            maxLength={RULES.text.max}
            value={f.description}
            onChange={(e) => set({ description: clean(e.target.value, RULES.text) })}
          />
          {errs.description && <small className="err">{errs.description}</small>}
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
          <button className="btn dark">Send request</button>
        </div>
      </form>
    </Modal>
  );
}

export default function MemberRequests() {
  const me = useCurrentProfile();
  const confirm = useConfirm();
  const { data, error, reload } = useQuery(
    async () => {
      const [requests, venues] = await Promise.all([fetchMyRequests(me.id), fetchVenues()]);
      return { requests, venues };
    },
    ["event_requests", "venues"],
    "m-requests",
  );
  const [start, setStart] = useState<Start | null>(null);

  // "Request" on the calendar or a place card opens the form already filled in
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.has("venue") || q.has("date")) {
      setStart({ venueId: q.get("venue") ?? "", date: q.get("date") ?? "" });
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);

  if (!data) return error ? <p className="ap-empty">Could not load your requests.</p> : <ListSkeleton />;
  const venues = data.venues.filter((v) => v.active);

  const withdraw = async (id: string) => {
    if (
      !(await confirm({
        title: "Withdraw request?",
        message: "The officers will no longer review it.",
        action: "Withdraw",
        danger: true,
      }))
    )
      return;
    await db.rpc("member_cancel_request", { p_id: id });
    reload();
  };

  return (
    <>
      <PageHead title="Request an event">
        <button className="btn" onClick={() => setStart({ venueId: "", date: "" })}>
          <Icon name="plus" size={18} />
          New request
        </button>
      </PageHead>
      {start && (
        <RequestModal
          venues={venues}
          start={start}
          onClose={(sent) => {
            setStart(null);
            if (sent) reload();
          }}
        />
      )}
      {!data.requests.length ? (
        <p className="ap-empty">You have not requested an event yet.</p>
      ) : (
        <div className="ap-cards">
          {data.requests.map((r) => {
            const venue = data.venues.find((v) => v.id === r.venue_id);
            return (
              <RequestCard
                key={r.id}
                request={r}
                image={venue?.image_url}
                place={venue?.name ?? (r.venue_name || "No place")}
              >
                {r.status === "pending" && (
                  <button className="sm btn-line" onClick={() => withdraw(r.id)}>
                    Withdraw
                  </button>
                )}
              </RequestCard>
            );
          })}
        </div>
      )}
    </>
  );
}
