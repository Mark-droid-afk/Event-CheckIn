"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { db } from "@/lib/supabase";
import { useSession } from "./useSession";
export default function LoginGate({ children }: { children: React.ReactNode }) {
  const session = useSession();
  const id = session?.user.id;
  const [officer, setOfficer] = useState<boolean>();
  useEffect(() => {
    setOfficer(undefined);
    if (id) db.from("officers").select().eq("user_id", id).then(r => setOfficer(!!r.data?.length));
  }, [id]);
  if (session === null) return <section className="tile narrow"><h2>Please sign in first</h2><Link className="btn" href="/login">Sign in</Link></section>;
  if (officer === undefined) return <p>Loading…</p>;
  if (!officer) return <section className="tile narrow"><h2>Waiting for approval</h2><p>An admin needs to approve your account.</p></section>;
  return <>{children}</>;
}