"use client";
import { useId, useState } from "react";
import { RULES, clean } from "@/lib/validation";
import type { Role } from "@/features/auth/useProfile";

export type Account = { id: string; email: string; full_name: string; role: Role };
type Props = { value: string; accounts: Account[]; error?: string; onChange: (email: string) => void };

/** Type a new email, or pick one that already signed up. */
export default function EmailPicker({ value, accounts, error, onChange }: Props) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const needle = value.trim().toLowerCase();
  const exact = accounts.some((a) => a.email.toLowerCase() === needle);
  const shown = accounts
    .filter((a) => exact || `${a.email} ${a.full_name}`.toLowerCase().includes(needle))
    .slice(0, 30);

  return (
    <div
      className="field ap-combo"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <label htmlFor={id}>Email</label>
      <div className="field-row">
        <input
          id={id}
          type="email"
          value={value}
          maxLength={RULES.email.max}
          autoComplete="off"
          placeholder="Pick from the system or type a new one"
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-invalid={!!error}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Escape" && open) {
              e.preventDefault();
              e.stopPropagation();
              setOpen(false);
            }
          }}
          onChange={(e) => {
            setOpen(true);
            onChange(clean(e.target.value, RULES.email));
          }}
        />
        <button type="button" className="eye" onClick={() => setOpen(!open)}>
          {open ? "Close" : `List (${accounts.length})`}
        </button>
      </div>
      {open && (
        <ul className="ap-combo-list" id={`${id}-list`} role="listbox">
          {shown.map((a) => (
            <li key={a.id} role="option" aria-selected={a.email === value}>
              <button
                type="button"
                onClick={() => {
                  onChange(a.email);
                  setOpen(false);
                }}
              >
                <b>{a.email}</b>
                <small>
                  {a.full_name || "No name"} · {a.role}
                </small>
              </button>
            </li>
          ))}
          {!shown.length && (
            <li className="ap-muted">No account with that email. Fill the fields below to create it.</li>
          )}
        </ul>
      )}
      <small className={error ? "err" : "hint"}>
        {error || "Accounts waiting for approval and members are listed."}
      </small>
    </div>
  );
}
