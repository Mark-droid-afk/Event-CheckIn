"use client";
import { useEffect, useRef } from "react";
import type { ScanMode } from "@/features/attendance/domain/attendance";

type Actions = { setMode: (mode: ScanMode) => void; toggleCamera: () => void };

export function useScanShortcuts(actions: Actions) {
  const latest = useRef(actions);
  latest.current = actions;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).closest("input, textarea, select");
      if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === "i") latest.current.setMode("in");
      else if (key === "o") latest.current.setMode("out");
      else if (key === "c") latest.current.toggleCamera();
      else if (key === "m") {
        e.preventDefault();
        document.getElementById("manual-code")?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
