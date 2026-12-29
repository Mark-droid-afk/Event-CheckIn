"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { db } from "@/lib/supabase";
import { checkPassword } from "@/lib/validation";
import AuthShell from "@/features/auth/AuthShell";
import Field from "@/features/ui/Field";
export default function Reset() {
  const router = useRouter();
  const [ready, setReady] = useState(false),
    [pw, setPw] = useState(""),
    [pw2, setPw2] = useState("");
  const [errs, setErrs] = useState<Record<string, string>>({}),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    db.auth.getSession().then(({ data }) => {
      if (data.session) setReady(true);
    });
    const { data } = db.auth.onAuthStateChange((ev) => {
      if (ev === "PASSWORD_RECOVERY") setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next = { pw: checkPassword(pw), pw2: pw === pw2 ? "" : "Passwords do not match." };
    setErrs(next);
    if (next.pw || next.pw2) return;
    setBusy(true);
    const { error } = await db.auth.updateUser({ password: pw });
    if (error) {
      setBusy(false);
      return setErrs({ form: error.message });
    }
    await db.auth.signOut();
    router.push("/login");
  };
  return (
    <AuthShell side="center" title="New password" subtitle="Choose a strong password">
      {!ready ? (
        <p className="auth-foot">
          Open this page from the link in your reset email. <Link href="/forgot-password">Send a new link</Link>
        </p>
      ) : (
        <form onSubmit={submit} noValidate>
          <Field
            label="New password"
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
            {busy ? "Saving…" : "Save password"}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
