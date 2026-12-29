"use client";
import { RULES, clean } from "@/lib/validation";
import Field from "@/features/ui/Field";
import { useQuery } from "@/features/live/useQuery";
import { fetchVenues } from "@/features/venues/data/venueRepository";
import VenueImage from "@/features/venues/VenueImage";
import { CATEGORIES, type EventForm } from "./domain/eventForm";

type Props = { form: EventForm; errors: Record<string, string>; onChange: (patch: Partial<EventForm>) => void };

/** The inputs shared by "New event" and "Event details". */
export default function EventFields({ form, errors, onChange }: Props) {
  const venues = useQuery(fetchVenues, ["venues"]).data ?? [];
  const venue = venues.find((v) => v.id === form.venueId);

  return (
    <>
      <Field
        label="Event name"
        value={form.name}
        onChange={(name) => onChange({ name })}
        rule={RULES.eventName}
        error={errors.name}
        placeholder="General Assembly"
      />
      <div className="ap-pair">
        <label className="ap-extra">
          Category
          <select value={form.category} onChange={(e) => onChange({ category: e.target.value })}>
            <option value="">Choose one</option>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <Field label="Date" type="date" value={form.date} onChange={(date) => onChange({ date })} error={errors.date} />
      </div>
      <Field
        label="Last day (only for events longer than one day)"
        type="date"
        value={form.endDate}
        onChange={(endDate) => onChange({ endDate })}
        error={errors.endDate}
      />
      <div className="ap-pair">
        <Field label="Starts" type="time" value={form.start} onChange={(start) => onChange({ start })} />
        <Field label="Ends" type="time" value={form.end} onChange={(end) => onChange({ end })} error={errors.end} />
      </div>
      <div className="ap-pair">
        <label className="ap-extra">
          Place
          <select value={form.venueId} onChange={(e) => onChange({ venueId: e.target.value })}>
            <option value="">No place yet</option>
            {venues
              .filter((v) => v.active || v.id === form.venueId)
              .map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                  {v.capacity ? ` (fits ${v.capacity})` : ""}
                </option>
              ))}
          </select>
          {!venues.length && <small className="ap-muted">Add places on the Places page.</small>}
        </label>
        <Field
          label="How many can join"
          value={form.capacity}
          onChange={(capacity) => onChange({ capacity })}
          rule={RULES.number}
          error={errors.capacity}
          hint={
            venue?.capacity && Number(form.capacity) > venue.capacity
              ? `More than the place fits (${venue.capacity}).`
              : "Empty means no limit."
          }
        />
      </div>
      {venue && (
        <div className="ap-venue-peek">
          <VenueImage src={venue.image_url} name={venue.name} />
          <span>{venue.location || venue.name}</span>
        </div>
      )}
      <Field
        label="Organizer"
        value={form.organizer}
        onChange={(organizer) => onChange({ organizer })}
        rule={RULES.eventName}
        error={errors.organizer}
        placeholder="Student Council"
      />
      <label className="ap-extra">
        Description
        <textarea
          rows={3}
          value={form.description}
          maxLength={RULES.text.max}
          onChange={(e) => onChange({ description: clean(e.target.value, RULES.text) })}
          placeholder="What is it about? What should people bring?"
        />
        {errors.description && <small className="err">{errors.description}</small>}
      </label>
      <label className="ap-check">
        <input type="checkbox" checked={form.open} onChange={(e) => onChange({ open: e.target.checked })} /> Members can
        see and register for this event
      </label>
    </>
  );
}
