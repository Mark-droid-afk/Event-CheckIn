"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { loadPrefs, savePrefs, type Prefs } from "./prefs";

type Ctx = { prefs: Prefs; setPrefs: (patch: Partial<Prefs>) => void; effective: "light" | "dark" };
const PrefsCtx = createContext<Ctx | null>(null);

/** Keeps the user's look and behaviour settings. Only rendered in the browser, after sign-in. */
export function PrefsProvider({ children }: { children: React.ReactNode }) {
  const [prefs, setState] = useState<Prefs>(loadPrefs);
  const [systemDark, setSystemDark] = useState(() => window.matchMedia("(prefers-color-scheme: dark)").matches);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const on = () => setSystemDark(media.matches);
    media.addEventListener("change", on);
    return () => media.removeEventListener("change", on);
  }, []);

  const setPrefs = useCallback((patch: Partial<Prefs>) => {
    setState((prev) => {
      const next = { ...prev, ...patch };
      savePrefs(next);
      return next;
    });
  }, []);

  const effective = prefs.theme === "system" ? (systemDark ? "dark" : "light") : prefs.theme;
  return <PrefsCtx.Provider value={{ prefs, setPrefs, effective }}>{children}</PrefsCtx.Provider>;
}

export function usePrefs(): Ctx {
  const ctx = useContext(PrefsCtx);
  if (!ctx) throw new Error("usePrefs must be used inside PrefsProvider");
  return ctx;
}
