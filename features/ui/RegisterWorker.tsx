"use client";
import { useEffect } from "react";

/** Makes the site installable and lets opened pages load again without internet. */
export default function RegisterWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production") navigator.serviceWorker?.register("/sw.js").catch(() => {});
  }, []);
  return null;
}
