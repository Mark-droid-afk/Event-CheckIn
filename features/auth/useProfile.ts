"use client";
import { useCallback, useEffect, useState } from "react";
import { db } from "@/lib/supabase";
import { useSession } from "./useSession";

export type Role = "pending" | "member" | "officer" | "admin";
export type Profile = {
  id: string;
  email: string;
  full_name: string;
  nickname: string;
  organization: string;
  avatar_color: string;
  role: Role;
};
type ProfileState = { status: "loading" | "out" } | { status: "ready"; profile: Profile; reload: () => void };

const FULL = "id,email,full_name,nickname,organization,avatar_color,role";
const BASE = "id,email,full_name,role";
const EXTRAS = { nickname: "", organization: "", avatar_color: "cyan" };

export function useProfile(): ProfileState {
  const session = useSession();
  const uid = session?.user.id;
  const email = session?.user.email ?? "";
  const [profile, setProfile] = useState<Profile>();
  const [tick, setTick] = useState(0);
  const reload = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    setProfile(undefined);
  }, [uid]);

  useEffect(() => {
    if (!uid) return;
    let stale = false;
    (async () => {
      let r = await db.from("profiles").select(FULL).eq("id", uid).maybeSingle();
      // still works if the newest database columns have not been added yet
      if (r.error) r = await db.from("profiles").select(BASE).eq("id", uid).maybeSingle();
      if (stale) return;
      const row = r.data as Partial<Profile> | null;
      setProfile(
        row ? ({ ...EXTRAS, ...row } as Profile) : { id: uid, email, full_name: "", ...EXTRAS, role: "pending" },
      );
    })();
    return () => {
      stale = true;
    };
  }, [uid, email, tick]);

  if (session === undefined) return { status: "loading" };
  if (session === null) return { status: "out" };
  return profile ? { status: "ready", profile, reload } : { status: "loading" };
}
