"use client";
import { useCallback, useRef, useState } from "react";
import { db } from "@/lib/supabase";

/** Remembers what each page last loaded, so going back to it shows at once while fresh data loads. */
const store = new Map<string, unknown>();
let user = "";

// never show one person's data to the next person on the same computer
db.auth.onAuthStateChange((_, session) => {
  const next = session?.user.id ?? "";
  if (next !== user) store.clear();
  user = next;
});

/** Like useState, but the value survives leaving the page. Without a key it is plain state. */
export function useCached<T>(key: string | undefined, initial: T) {
  const [value, setValue] = useState<T>(() => (key && store.has(key) ? (store.get(key) as T) : initial));
  const owner = useRef(user);
  const set = useCallback(
    (next: T) => {
      owner.current ||= user; // the session may not have been read yet on the first render
      if (key && owner.current === user) store.set(key, next);
      setValue(next);
    },
    [key],
  );
  return [value, set] as const;
}
