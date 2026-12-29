"use client";
import { useEffect, useState } from "react";
import { syncQueue } from "@/features/attendance/data/attendanceRepository";
import { QUEUE_EVENT, readQueue } from "./offlineQueue";

/** Shows how many scans are waiting, and sends them when the internet is back. */
export default function SyncBadge() {
  const [waiting, setWaiting] = useState(0);
  useEffect(() => {
    const count = () => setWaiting(readQueue().length);
    const sync = () => {
      if (navigator.onLine) syncQueue();
    };
    count();
    sync();
    window.addEventListener(QUEUE_EVENT, count);
    window.addEventListener("online", sync);
    const timer = setInterval(sync, 15_000);
    return () => {
      window.removeEventListener(QUEUE_EVENT, count);
      window.removeEventListener("online", sync);
      clearInterval(timer);
    };
  }, []);
  if (!waiting) return null;
  return (
    <span className="ap-chip pending" role="status">
      {waiting} scan{waiting > 1 ? "s" : ""} waiting to sync
    </span>
  );
}
