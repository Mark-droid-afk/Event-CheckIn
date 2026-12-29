"use client";
import { useState } from "react";
import { db } from "@/lib/supabase";
import { RULES, check } from "@/lib/validation";
import { useCurrentProfile, useReloadProfile } from "@/features/auth/ProfileContext";
import { AVATAR_COLORS } from "@/features/auth/avatar";
import Field from "@/features/ui/Field";
import { useConfirm } from "@/features/ui/ConfirmProvider";

export default function ProfileForm() {
  const confirm = useConfirm();
  const me = useCurrentProfile();
  const reload = useReloadProfile();
  const [name, setName] = useState(me.full_name);
  const [nick, setNick] = useState(me.nickname);
  const [org, setOrg] = useState(me.organization);
  const [color, setColor] = useState(me.avatar_color);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    const next = {
      name: name ? check(name, RULES.name) : "",
      nick: nick ? (nick.length > 20 ? "Keep it under 20 characters." : check(nick, RULES.name)) : "",
      org: org ? check(org, RULES.eventName) : "",
    };
    setErrs(next);
    if (next.name || next.nick || next.org) return;
    if (
      !(await confirm({
        title: "Save profile?",
        message: "Update your name, organization and avatar.",
        action: "Save",
      }))
    )
      return;
    setBusy(true);
    const { error } = await db.rpc(me.role === "member" ? "gp_update_profile" : "update_my_profile", {
      p_full_name: name.trim(),
      p_nickname: nick.trim(),
      p_organization: org.trim(),
      p_avatar_color: color,
    });
    setBusy(false);
    if (error) return setErrs({ form: "Could not save. Make sure the latest database script was run." });
    reload();
    setMsg("Profile saved.");
  };

  return (
    <form onSubmit={save} noValidate className="ap-fields">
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
        label="Nickname (used in greetings)"
        value={nick}
        onChange={setNick}
        rule={RULES.name}
        error={errs.nick}
        hint="Up to 20 characters."
        placeholder="Juan"
      />
      <Field
        label="Organization"
        value={org}
        onChange={setOrg}
        rule={RULES.eventName}
        error={errs.org}
        placeholder="KATAGA"
      />
      <div className="field ap-wide">
        <label>Avatar color</label>
        <div className="ap-swatches">
          {Object.entries(AVATAR_COLORS).map(([key, hex]) => (
            <button
              type="button"
              key={key}
              className={`ap-dot ${color === key ? "on" : ""}`}
              style={{ background: hex }}
              aria-label={key}
              aria-pressed={color === key}
              onClick={() => setColor(key)}
            />
          ))}
        </div>
      </div>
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
        {busy ? "Saving…" : "Save profile"}
      </button>
    </form>
  );
}
