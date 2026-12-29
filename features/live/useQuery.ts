"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLive } from "./useLive";
import { useCached } from "./cache";

/** Loads data, keeps it fresh, and remembers if the last try failed. */
/** Give a `key` to show the last result straight away next time. Only for loads with fixed inputs. */
export function useQuery<T>(load: () => Promise<T>, tables: string[], key?: string) {
  const [data, setData] = useCached<T | null>(key, null);
  const [error, setError] = useState(false);
  const loader = useRef(load);
  loader.current = load;

  const reload = useCallback(async () => {
    try {
      setData(await loader.current());
      setError(false);
    } catch {
      setError(true);
    }
  }, [setData]);
  useEffect(() => {
    reload();
  }, [reload]);
  useLive(tables, reload);

  return { data, error, reload };
}

/** Supabase answers with { data, error }. This turns it into data or a thrown error. */
export async function unwrap<T>(query: PromiseLike<{ data: unknown; error: unknown }>): Promise<T> {
  const { data, error } = await query;
  if (error) throw error;
  return data as T;
}
