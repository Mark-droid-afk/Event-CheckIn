"use client";
import { useState } from "react";
import { db } from "@/lib/supabase";
import { RULES, clean } from "@/lib/validation";
import Modal from "@/features/ui/Modal";
import { memberError, type MemberEvent } from "./data";

export default function RateModal({ event, onClose }: { event: MemberEvent; onClose: (saved: boolean) => void }) {
  const [rating, setRating] = useState(event.my_rating ?? 0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rating) return setError("Choose 1 to 5 stars.");
    const r = await db.rpc("member_rate", { p_event: event.id, p_rating: rating, p_comment: comment.trim() });
    if (r.error) return setError(memberError(r.error.message));
    onClose(true);
  };
  return (
    <Modal title="Rate this event" onClose={() => onClose(false)}>
      <form onSubmit={submit} noValidate>
        <p>
          <b>{event.name}</b>
        </p>
        <div className="ap-stars" role="radiogroup" aria-label="Rating">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              type="button"
              key={n}
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} stars`}
              className={n <= rating ? "on" : ""}
              onClick={() => setRating(n)}
            >
              ★
            </button>
          ))}
        </div>
        <label className="ap-extra">
          Comment (optional)
          <textarea
            rows={3}
            maxLength={300}
            value={comment}
            onChange={(e) => setComment(clean(e.target.value, { ...RULES.text, max: 300 }))}
          />
        </label>
        {error && (
          <p className="err" role="alert">
            {error}
          </p>
        )}
        <div className="ap-modal-actions">
          <button type="button" className="btn btn-line" onClick={() => onClose(false)}>
            Cancel
          </button>
          <button className="btn dark">Send rating</button>
        </div>
      </form>
    </Modal>
  );
}
