"use client";
import { useId, useState } from "react";
import { clean, type Rule } from "@/lib/validation";
type Props = {
  label: string;
  value: string;
  onChange: (v: string) => void;
  rule?: Rule;
  error?: string;
  hint?: string;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
};
export default function Field({
  label,
  value,
  onChange,
  rule,
  error,
  hint,
  type = "text",
  placeholder,
  autoComplete,
}: Props) {
  const id = useId();
  const [show, setShow] = useState(false);
  const pw = type === "password";
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="field-row">
        <input
          id={id}
          type={pw && show ? "text" : type}
          value={value}
          placeholder={placeholder}
          autoComplete={autoComplete}
          className={pw ? "has-eye" : ""}
          maxLength={rule?.max ?? (pw ? 72 : undefined)}
          aria-invalid={!!error}
          aria-describedby={`${id}-m`}
          onChange={(e) => onChange(rule ? clean(e.target.value, rule) : e.target.value)}
        />
        {pw && (
          <button type="button" className="eye" onClick={() => setShow(!show)}>
            {show ? "Hide" : "Show"}
          </button>
        )}
      </div>
      <small id={`${id}-m`} className={error ? "err" : "hint"} role={error ? "alert" : undefined}>
        {error || hint}
      </small>
    </div>
  );
}
