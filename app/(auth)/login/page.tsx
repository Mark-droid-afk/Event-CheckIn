"use client";
import { useState } from "react";
import { db } from "@/lib/supabase";
import { RULES, check } from "@/lib/validation";
import AuthShell from "@/features/auth/AuthShell";
import AuthLink from "@/features/auth/AuthLink";
import Field from "@/features/ui/Field";
export default function Login() {
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState("");
  const [errs, setErrs] = useState<Record<string, string>>({}),
    [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next = { email: check(email, RULES.email), password: password ? "" : "Enter your password." };
    setErrs(next);
    if (next.email || next.password) return;
    setBusy(true);
    const { error } = await db.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) return setErrs({ form: "Incorrect email or password." });
    window.dispatchEvent(new CustomEvent("wipe-go", { detail: "/dashboard" }));
  };
  return (
    <AuthShell side="left" title="Welcome back" subtitle="Sign in to manage your events">
      <form onSubmit={submit} noValidate>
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
          value={password}
          onChange={setPassword}
          error={errs.password}
          placeholder="Your password"
          autoComplete="current-password"
        />
        <div className="auth-links">
          <span />
          <AuthLink href="/forgot-password" exit="fade">
            Forgot password?
          </AuthLink>
        </div>
        <p className="form-err" role="alert">
          {errs.form}
        </p>
        <button className="wide-btn" disabled={busy}>
          {busy ? "Signing in…" : "Log in"}
        </button>
      </form>
      <p className="auth-foot">
        Don&apos;t have an account?{" "}
        <AuthLink href="/signup" exit="fade">
          Create one
        </AuthLink>
      </p>
    </AuthShell>
  );
}
