"use client";
import { useState } from "react";
import Link from "next/link";
import { db } from "@/lib/supabase";
import { RULES, check } from "@/lib/validation";
import { useCurrentProfile, useReloadProfile } from "@/features/auth/ProfileContext";
import Field from "@/features/ui/Field";

/** Shown once, until the person tells us what to call them. */
export default function NameBanner() {
  const me = useCurrentProfile();
  const reload = useReloadProfile();
  const [nick, setNick] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = nick.length > 20 ? "Keep it under 20 characters." : check(nick, RULES.name);
    setErr(problem);
    if (problem) return;
    setBusy(true);
    const { error } = await db.rpc("update_my_profile", {
      p_full_name: me.full_name,
      p_nickname: nick.trim(),
      p_organization: me.organization,
      p_avatar_color: me.avatar_color,
    });
    setBusy(false);
    if (error) return setErr("Could not save. Make sure the latest database script was run.");
    reload();
  };

  return (
    <form className="ap-panel ap-welcome" onSubmit={save} noValidate>
      <div>
        <h2>Welcome to GatePass</h2>
        <p className="ap-muted">Tell us what to call you. You can change it any time in Settings.</p>
      </div>
      <Field label="Your nickname" value={nick} onChange={setNick} rule={RULES.name} error={err} placeholder="Mark" />
      <div className="ap-actions">
        <button className="btn dark" disabled={busy}>
          {busy ? "Saving…" : "Save name"}
        </button>
        <Link href="/dashboard/settings" className="ap-linkbtn">
          Full profile
        </Link>
      </div>
    </form>
  );
}
