"use client";
import { useState } from "react";
import { db } from "@/lib/supabase";
import { RULES, check } from "@/lib/validation";
import AuthShell from "@/features/auth/AuthShell";
import AuthLink from "@/features/auth/AuthLink";
import Field from "@/features/ui/Field";
export default function Forgot() {
  const [email, setEmail] = useState(""),
    [err, setErr] = useState(""),
    [busy, setBusy] = useState(false),
    [sent, setSent] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const m = check(email, RULES.email);
    setErr(m);
    if (m) return;
    setBusy(true);
    const { error } = await db.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (error && error.status === 429) return setErr("Too many requests. Please wait a minute and try again.");
    setSent(true);
  };
  return (
    <AuthShell side="center" title="Forgot password" subtitle="We will email you a reset link">
      {sent ? (
        <p className="auth-foot">
          If that email has an account, a reset link is on its way. Check your inbox and spam folder.
        </p>
      ) : (
        <form onSubmit={submit} noValidate>
          <Field
            label="Email"
            type="email"
            value={email}
            onChange={setEmail}
            rule={RULES.email}
            error={err}
            placeholder="name@example.com"
            autoComplete="email"
          />
          <button className="wide-btn" disabled={busy}>
            {busy ? "Sending…" : "Send reset link"}
          </button>
        </form>
      )}
      <p className="auth-foot">
        <AuthLink href="/login" exit="fade">
          Back to log in
        </AuthLink>
      </p>
    </AuthShell>
  );
}
