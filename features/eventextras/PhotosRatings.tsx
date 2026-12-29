"use client";
import { useState } from "react";
import { db } from "@/lib/supabase";
import { RULES, clean } from "@/lib/validation";
import { unwrap, useQuery } from "@/features/live/useQuery";
import { useConfirm } from "@/features/ui/ConfirmProvider";
import { uploadPlaceImage } from "@/features/venues/data/venueRepository";

type Photo = { id: string; url: string; caption: string };
type Rating = { member_id: string; rating: number; comment: string };

export default function PhotosRatings({ eventId }: { eventId: string }) {
  const confirm = useConfirm();
  const { data, error, reload } = useQuery(async () => {
    const [photos, ratings] = await Promise.all([
      unwrap<Photo[]>(db.from("event_photos").select("id,url,caption").eq("event_id", eventId).order("created_at")),
      unwrap<Rating[]>(db.from("event_ratings").select("member_id,rating,comment").eq("event_id", eventId)),
    ]);
    return { photos, ratings };
  }, ["event_photos", "event_ratings"]);
  const [caption, setCaption] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  if (!data)
    return <p className="ap-empty">{error ? "Run the 005 database script to use photos and ratings." : "Loading…"}</p>;
  const average = data.ratings.length
    ? (data.ratings.reduce((n, r) => n + r.rating, 0) / data.ratings.length).toFixed(1)
    : "-";

  const upload = async (input: HTMLInputElement) => {
    const file = input.files?.[0];
    if (!file) return;
    setBusy(true);
    const result = await uploadPlaceImage(file);
    const problem =
      "error" in result
        ? result.error
        : (await db.from("event_photos").insert({ event_id: eventId, url: result.url, caption: caption.trim() })).error
          ? "Could not save the photo."
          : "";
    setBusy(false);
    setMsg(problem);
    input.value = "";
    if (!problem) setCaption("");
    reload();
  };
  const remove = async (p: Photo) => {
    if (
      !(await confirm({
        title: "Delete photo?",
        message: "Members will no longer see it.",
        action: "Delete",
        danger: true,
      }))
    )
      return;
    await db.from("event_photos").delete().eq("id", p.id);
    reload();
  };

  return (
    <div className="ap-columns">
      <section className="ap-panel">
        <h2>Photos</h2>
        <label className="ap-extra">
          Caption (optional)
          <input
            value={caption}
            maxLength={100}
            onChange={(e) => setCaption(clean(e.target.value, { ...RULES.text, max: 100 }))}
          />
        </label>
        <label className="ap-extra">
          Add a photo
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            disabled={busy}
            onChange={(e) => upload(e.target)}
          />
        </label>
        {msg && (
          <p className="err" role="alert">
            {msg}
          </p>
        )}
        <div className="ap-gallery">
          {data.photos.map((p) => (
            <figure key={p.id}>
              <img src={p.url} alt={p.caption} />
              <figcaption>{p.caption}</figcaption>
              <button className="sm btn-line" onClick={() => remove(p)}>
                Delete
              </button>
            </figure>
          ))}
        </div>
      </section>
      <section className="ap-panel">
        <h2>Ratings: {average} / 5</h2>
        {!data.ratings.length ? (
          <p className="ap-empty">No ratings yet. Members rate after attending.</p>
        ) : (
          <ul className="ap-list">
            {data.ratings.map((r) => (
              <li key={r.member_id}>
                <div>{r.comment || <span className="ap-muted">No comment</span>}</div>
                <b>{r.rating} / 5</b>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
