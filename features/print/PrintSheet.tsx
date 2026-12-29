"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import type { Attendee } from "@/lib/supabase";
import { fetchAttendees } from "@/features/attendance/data/attendanceRepository";
import { fetchEvent } from "@/features/events/data/eventRepository";

type Layout = "sheet" | "badges";

export default function PrintSheet({ id }: { id: string }) {
  const [title, setTitle] = useState("");
  const [people, setPeople] = useState<Attendee[] | null>(null);
  const [layout, setLayout] = useState<Layout>("sheet");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    Promise.all([fetchEvent(id), fetchAttendees(id)])
      .then(([event, list]) => {
        setTitle(event?.name ?? "");
        setPeople(list.filter((a) => a.status === "registered"));
      })
      .catch(() => setFailed(true));
  }, [id]);

  if (failed) return <p className="ap-empty">Could not load the tickets.</p>;
  if (!people) return <p className="ap-empty">Loading…</p>;

  return (
    <>
      <div className="ap-actions ap-noprint">
        <Link href={`/dashboard/events/${id}`} className="btn btn-line sm">
          Back
        </Link>
        <button className={`ap-tab ${layout === "sheet" ? "on" : ""}`} onClick={() => setLayout("sheet")}>
          QR sheet
        </button>
        <button className={`ap-tab ${layout === "badges" ? "on" : ""}`} onClick={() => setLayout("badges")}>
          Name badges
        </button>
        <button className="btn dark sm" onClick={() => window.print()}>
          Print or save as PDF
        </button>
      </div>
      <div className={`ap-print ${layout}`}>
        {people.map((a) => (
          <div className="ap-card" key={a.id}>
            <small>{title}</small>
            <b>{a.name}</b>
            <span>{a.section}</span>
            <QRCodeSVG value={a.token} size={layout === "sheet" ? 110 : 90} marginSize={2} />
            <small>{a.token.slice(0, 8).toUpperCase()}</small>
          </div>
        ))}
      </div>
    </>
  );
}
