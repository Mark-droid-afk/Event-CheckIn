"use client";
import { QRCodeSVG } from "qrcode.react";
import { db } from "@/lib/supabase";
import PageHead from "@/features/shell/PageHead";
import { ListSkeleton } from "@/features/shell/Skeleton";
import { unwrap, useQuery } from "@/features/live/useQuery";
import { useCurrentProfile } from "@/features/auth/ProfileContext";
import { pastEvents, useMemberEvents } from "./data";
import { badges, points } from "./points";

export default function MyQr() {
  const me = useCurrentProfile();
  const code = useQuery(
    () =>
      unwrap<{ member_code: string } | null>(db.from("profiles").select("member_code").eq("id", me.id).maybeSingle()),
    [],
  );
  const events = useMemberEvents();
  if (!code.data || !events.data)
    return code.error || events.error ? (
      <p className="ap-empty">Your member QR is not ready. An officer needs to run the 005 database script.</p>
    ) : (
      <ListSkeleton />
    );
  const attended = pastEvents(events.data).filter((e) => e.checked_in_at).length;

  return (
    <>
      <PageHead title="My QR ID" />
      <div className="ap-split">
        <section className="ap-panel ap-poster">
          <span className="ap-qr">
            <QRCodeSVG value={code.data.member_code} size={240} marginSize={2} />
          </span>
          <h2>{me.full_name || me.email}</h2>
          <p className="ap-muted">
            Show this to an officer instead of a ticket. You still need to register for the event.
          </p>
        </section>
        <section className="ap-panel">
          <h2>{points(attended)} points</h2>
          <p className="ap-muted">10 points for each event you attend.</p>
          <ul className="ap-list">
            {badges(attended).map((b) => (
              <li key={b.name}>
                <div>
                  <b>{b.name}</b>
                  <br />
                  <small className="ap-muted">
                    Attend {b.need} event{b.need > 1 ? "s" : ""}
                  </small>
                </div>
                <span className={`ap-chip ${b.earned ? "on" : ""}`}>
                  {b.earned ? "Earned" : `${attended} / ${b.need}`}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
