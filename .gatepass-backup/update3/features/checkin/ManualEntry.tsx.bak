"use client";
import { useState } from "react";

type Props = { people: { token: string }[]; onCode: (token: string) => void };

/** For when the camera cannot read the QR: type the code printed under it. */
export default function ManualEntry({ people, onCode }: Props) {
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const typed = code.trim().toLowerCase();
    if (typed.length < 8) return setErr("Type the 8-character code from the ticket.");
    const matches = people.filter(p => p.token.startsWith(typed));
    if (matches.length !== 1) return setErr("No ticket with that code in this event.");
    setErr(""); setCode("");
    onCode(matches[0].token);
  };

  return (
    <form className="ap-actions" onSubmit={submit}>
      <input id="manual-code" value={code} maxLength={36} placeholder="Ticket code" aria-label="Ticket code" autoComplete="off" onChange={e => setCode(e.target.value)} />
      <button className="sm">Enter</button>
      {err && <small className="err" role="alert">{err}</small>}
    </form>
  );
}
