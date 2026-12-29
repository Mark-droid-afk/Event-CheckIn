"use client";
import { useState } from "react";
import { db } from "@/lib/supabase";
import { RULES, check, clean } from "@/lib/validation";
import Field from "@/features/ui/Field";
import Stars from "./Stars";
const ROLES = ["Student", "Officer", "Adviser", "Guest"];
export default function FeedbackForm() {
  const [name, setName] = useState(""),
    [msg, setMsg] = useState(""),
    [rating, setRating] = useState(0),
    [trap, setTrap] = useState(""),
    [role, setRole] = useState("Student");
  const [errs, setErrs] = useState<Record<string, string>>({}),
    [busy, setBusy] = useState(false),
    [done, setDone] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next = {
      name: check(name, RULES.name),
      msg: check(msg, RULES.message),
      rating: rating ? "" : "Pick a rating.",
    };
    setErrs(next);
    if (Object.values(next).some(Boolean)) return;
    if (trap) return setDone(true);
    if (!ROLES.includes(role)) return setErrs({ form: "Pick who you are." });
    let last = 0;
    try {
      last = Number(localStorage.getItem("fbAt")) || 0;
    } catch {}
    if (Date.now() - last < 60000) return setErrs({ form: "Please wait a minute before sending another." });
    setBusy(true);
    const { error } = await db.from("feedback").insert({ name: name.trim(), role, message: msg.trim(), rating });
    setBusy(false);
    if (error) return setErrs({ form: "Could not send. Please try again." });
    try {
      localStorage.setItem("fbAt", String(Date.now()));
    } catch {}
    setName("");
    setMsg("");
    setRating(0);
    setDone(true);
  };
  if (done)
    return (
      <div className="fb-form">
        <h3>Thank you</h3>
        <p>Your feedback was sent. It will appear on the home page once an officer approves it.</p>
        <button className="btn" onClick={() => setDone(false)}>
          Send another
        </button>
      </div>
    );
  return (
    <form className="fb-form" onSubmit={submit} noValidate>
      <h3>Share your feedback</h3>
      <p className="hint">Tell us how GatePass worked for your event.</p>
      <Field
        label="Your name"
        value={name}
        onChange={setName}
        rule={RULES.name}
        error={errs.name}
        placeholder="Juan Dela Cruz"
        autoComplete="name"
      />
      <div className="field">
        <label htmlFor="fb-role">I am a</label>
        <select id="fb-role" value={role} onChange={(e) => setRole(e.target.value)}>
          {ROLES.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </div>
      <div className="field">
        <label>Rating</label>
        <Stars value={rating} onChange={setRating} />
        <small className="err" role="alert">
          {errs.rating}
        </small>
      </div>
      <div className="field">
        <label htmlFor="fb-msg">Your feedback</label>
        <textarea
          id="fb-msg"
          rows={4}
          maxLength={RULES.message.max}
          value={msg}
          aria-invalid={!!errs.msg}
          placeholder="What worked well? What could be better?"
          onChange={(e) => setMsg(clean(e.target.value, RULES.message))}
        />
        <small className={errs.msg ? "err" : "hint"}>{errs.msg || `${msg.length}/${RULES.message.max}`}</small>
      </div>
      <input
        className="hp"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        value={trap}
        onChange={(e) => setTrap(e.target.value)}
      />
      <p className="form-err" role="alert">
        {errs.form}
      </p>
      <button className="wide-btn" disabled={busy}>
        {busy ? "Sending…" : "Send feedback"}
      </button>
    </form>
  );
}
