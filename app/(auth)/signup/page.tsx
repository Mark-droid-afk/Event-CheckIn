"use client";
import { useState } from "react";
import Link from "next/link";
import { db } from "@/lib/supabase";
import { RULES, check, checkPassword } from "@/lib/validation";
import AuthShell from "@/features/auth/AuthShell";
import AuthLink from "@/features/auth/AuthLink";
import Field from "@/features/ui/Field";
export default function Signup() {
  const [name, setName] = useState(""),
    [email, setEmail] = useState(""),
    [pw, setPw] = useState(""),
    [pw2, setPw2] = useState("");
  const [type, setType] = useState<"member" | "officer">("member");
  const [errs, setErrs] = useState<Record<string, string>>({}),
    [busy, setBusy] = useState(false),
    [done, setDone] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next = {
      name: check(name, RULES.name),
      email: check(email, RULES.email),
      pw: checkPassword(pw),
      pw2: pw === pw2 ? "" : "Passwords do not match.",
    };
    setErrs(next);
    if (Object.values(next).some(Boolean)) return;
    setBusy(true);
    const { error } = await db.auth.signUp({
      email: email.trim(),
      password: pw,
      options: {
        data: { full_name: name.trim(), account_type: type },
        emailRedirectTo: `${window.location.origin}/login`,
      },
    });
    setBusy(false);
    if (error) return setErrs({ form: error.message });
    setDone(true);
  };
  if (done)
    return (
      <AuthShell title="Check your email" subtitle="We sent you a confirmation link">
        <p className="auth-foot">
          {type === "member"
            ? "After confirming, log in to see events and get your tickets."
            : "After confirming, an admin must approve your account before you can use the dashboard."}
        </p>
        <p className="auth-foot">
          <Link href="/login">Back to log in</Link>
        </p>
      </AuthShell>
    );
  return (
    <AuthShell
      side="right"
      title="Create account"
      subtitle={type === "member" ? "Join events as a member" : "Join as an event officer"}
    >
      <form onSubmit={submit} noValidate>
        <div className="account-type" role="radiogroup" aria-label="Account type">
          {(
            [
              ["member", "I am a student / member"],
              ["officer", "I am an officer"],
            ] as const
          ).map(([key, label]) => (
            <button
              type="button"
              key={key}
              role="radio"
              aria-checked={type === key}
              className={type === key ? "on" : ""}
              onClick={() => setType(key)}
            >
              {label}
            </button>
          ))}
        </div>
        <Field
          label="Full name"
          value={name}
          onChange={setName}
          rule={RULES.name}
          error={errs.name}
          placeholder="Juan Dela Cruz"
          autoComplete="name"
        />
        <Field
          label="Email"
          type="email"
          value={email}
          onChange={setEmail}
          rule={RULES.email}
          error={errs.email}
          placeholder="name@example.com"
          autoComplete="email"
        />
        <Field
          label="Password"
          type="password"
          value={pw}
          onChange={setPw}
          error={errs.pw}
          hint="8+ characters with upper, lower and a number."
          autoComplete="new-password"
        />
        <Field
          label="Confirm password"
          type="password"
          value={pw2}
          onChange={setPw2}
          error={errs.pw2}
          autoComplete="new-password"
        />
        <p className="form-err" role="alert">
          {errs.form}
        </p>
        <button className="wide-btn" disabled={busy}>
          {busy ? "Creating…" : "Sign up"}
        </button>
      </form>
      <p className="auth-foot">
        Already have an account?{" "}
        <AuthLink href="/login" exit="left">
          Log in
        </AuthLink>
      </p>
    </AuthShell>
  );
}
