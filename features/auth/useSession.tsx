"use client";
import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { db } from "@/lib/supabase";
export function useSession() {
  const [s, setS] = useState<Session | null>();
  useEffect(() => {
    const { data } = db.auth.onAuthStateChange((_, x) => setS(x));
    return () => data.subscription.unsubscribe();
  }, []);
  return s;
}
