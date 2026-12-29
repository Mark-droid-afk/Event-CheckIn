import { createClient } from "@supabase/supabase-js";
import { db } from "@/lib/supabase";
import type { Role } from "@/features/auth/useProfile";

export type NewOfficer = { fullName: string; email: string; password: string; role: "officer" | "admin" };

/** A separate client, so creating an account does not sign the admin out. */
const signUpClient = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "gp-new-officer" },
  });

export async function setRole(id: string, role: Role) {
  const { data, error } = await db.from("profiles").update({ role }).eq("id", id).select("id");
  return !error && data.length > 0;
}

export async function createOfficer(officer: NewOfficer): Promise<{ ok: boolean; message: string }> {
  const { data, error } = await signUpClient().auth.signUp({
    email: officer.email,
    password: officer.password,
    options: { data: { full_name: officer.fullName }, emailRedirectTo: `${window.location.origin}/login` },
  });
  if (error) return { ok: false, message: error.message };
  if (!data.user || data.user.identities?.length === 0)
    return { ok: false, message: "That email already has an account." };

  const approved = await setRole(data.user.id, officer.role);
  const confirmNote = data.session ? "" : " They must click the confirmation email before logging in.";
  return {
    ok: true,
    message: approved
      ? `${officer.fullName} was added.${confirmNote}`
      : `Account created. Approve it under Waiting.${confirmNote}`,
  };
}
