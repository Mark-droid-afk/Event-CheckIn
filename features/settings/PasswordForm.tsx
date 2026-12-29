"use client";
import { useState } from "react";
import { db } from "@/lib/supabase";
import { checkPassword } from "@/lib/validation";
import Field from "@/features/ui/Field";
import { useConfirm } from "@/features/ui/ConfirmProvider";

export default function PasswordForm() {
  const confirm = useConfirm();
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    const next = { pw: checkPassword(pw), pw2: pw === pw2 ? "" : "Passwords do not match." };
    setErrs(next);
    if (next.pw || next.pw2) return;
    if (
      !(await confirm({
        title: "Change password?",
        message: "Use the new password the next time you log in.",
        action: "Change",
      }))
    )
      return;
    setBusy(true);
    const { error } = await db.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) return setErrs({ form: error.message });
    setPw("");
    setPw2("");
    setMsg("Password updated.");
  };

  return (
    <form onSubmit={submit} noValidate className="ap-fields">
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
      {errs.form && (
        <p className="err" role="alert">
          {errs.form}
        </p>
      )}
      {msg && (
        <p className="ap-ok" role="status">
          {msg}
        </p>
      )}
      <button className="btn dark" disabled={busy}>
        {busy ? "Saving…" : "Save password"}
      </button>
    </form>
  );
}
