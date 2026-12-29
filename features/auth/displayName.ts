import type { Profile } from "./useProfile";

/** The short name used in greetings: nickname, else first name, else a tidy version of the email. */
export function displayName(p: Pick<Profile, "nickname" | "full_name" | "email">) {
  if (p.nickname) return p.nickname;
  const first = p.full_name.trim().split(/\s+/)[0];
  if (first) return first;
  const local = (p.email.split("@")[0] ?? "").replace(/[\d._-]+$/, "").slice(0, 14) || "there";
  return local.charAt(0).toUpperCase() + local.slice(1);
}
