"use client";
import Link from "next/link";
import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { db } from "@/lib/supabase";
import { shortDate, timeRange } from "@/lib/format";
import PageHead from "@/features/shell/PageHead";
import { ListSkeleton } from "@/features/shell/Skeleton";
import { useConfirm } from "@/features/ui/ConfirmProvider";
import Icon from "@/features/ui/Icon";
import { memberError, upcomingTickets, useMemberEvents, type MemberEvent } from "./data";
import { addToCalendar } from "./ics";

export default function Tickets() {
  const confirm = useConfirm();
  const { data, error, reload } = useMemberEvents();
  const [msg, setMsg] = useState("");

  if (!data) return error ? <p className="ap-empty">Could not load your tickets.</p> : <ListSkeleton />;
  const tickets = upcomingTickets(data);

  const cancel = async (e: MemberEvent) => {
    if (
      !(await confirm({
        title: "Cancel registration?",
        message: `You will lose your place in ${e.name}.`,
        action: "Cancel registration",
        danger: true,
      }))
    )
      return;
    const r = await db.rpc("member_cancel", { p_event: e.id });
    setMsg(r.error ? memberError(r.error.message) : "");
    reload();
  };

  return (
    <>
      <PageHead title="My tickets" />
      {msg && (
        <p className="err" role="alert">
          {msg}
        </p>
      )}
      {!tickets.length ? (
        <p className="ap-empty">
          No tickets yet. <Link href="/member/events">Find an event</Link>
        </p>
      ) : (
        <div className="ap-cards">
          {tickets.map((e) => (
            <article key={e.id} className="ap-panel ap-card-item ap-ticket">
              <h3>{e.name}</h3>
              <p className="ap-muted">
                {[shortDate(e.date), timeRange(e.start_time, e.end_time), e.venue_name].filter(Boolean).join(" · ")}
              </p>
              {e.my_status === "waitlisted" || !e.token ? (
                <p className="ap-empty">You are on the waiting list. Your QR code appears here if a slot opens.</p>
              ) : (
                <>
                  <span className="ap-qr">
                    <QRCodeSVG value={e.token} size={180} marginSize={2} />
                  </span>
                  <p>
                    Code: <b>{e.token.slice(0, 8).toUpperCase()}</b>
                  </p>
                </>
              )}
              {e.checked_in_at && (
                <span className="ap-chip on">
                  <Icon name="check" size={14} />
                  Checked in
                </span>
              )}
              <div className="ap-actions">
                <button className="sm btn-line" onClick={() => addToCalendar(e)}>
                  Add to calendar
                </button>
                {e.token && e.my_status === "registered" && (
                  <Link href={`/ticket/${e.token}`} className="ap-linkbtn" target="_blank">
                    Full screen
                  </Link>
                )}
                {!e.checked_in_at && (
                  <button className="sm btn-line" onClick={() => cancel(e)}>
                    Cancel
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
