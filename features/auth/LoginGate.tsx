"use client";
import { useEffect, useState } from "react";
import { db } from "@/lib/supabase";
export default function LoginGate({ children }: { children: React.ReactNode }) {
  const [ok, setOk] = useState<boolean>();
  const [email, setEmail] = useState(""), [password, setPassword] = useState(""), [error, setError] = useState("");
  useEffect(() => {
    const { data } = db.auth.onAuthStateChange((_, s) => setOk(!!s));
    return () => data.subscription.unsubscribe();
  }, []);
  if (ok) return <>{children}</>;
  if (ok === undefined) return <p>Loading…</p>;
  const signIn = async () => setError((await db.auth.signInWithPassword({ email, password })).error?.message ?? "");
  return (<section className="tile">
    <h2>Officer sign in</h2>
    <input aria-label="Email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
    <input aria-label="Password" placeholder="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} />
    <button onClick={signIn}>Sign in</button><p role="alert">{error}</p>
  </section>);
}
